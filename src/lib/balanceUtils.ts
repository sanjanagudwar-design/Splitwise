import { type Expense, type Group, type User } from '../api/mockData';

export interface UserBalance {
  userId: string;
  netPaise: number; // positive = owed money, negative = owes money
  paidPaise: number;
  sharePaise: number;
}

export interface SimplifiedTransaction {
  fromUserId: string;
  fromUserName: string;
  toUserId: string;
  toUserName: string;
  toUserUpi?: string;
  amountPaise: number;
}

export interface FriendBalanceSummary {
  friend: User;
  netPaise: number; // > 0 => friend owes currentUser; < 0 => currentUser owes friend
  breakdown: {
    groupId: string;
    label: string;
    netPaise: number;
  }[];
}

/**
 * Calculates net balances for all members across provided expenses.
 */
export function calculateBalances(expenses: Expense[], members: User[]): Record<string, UserBalance> {
  const balances: Record<string, UserBalance> = {};

  members.forEach((m) => {
    balances[m.id] = {
      userId: m.id,
      netPaise: 0,
      paidPaise: 0,
      sharePaise: 0,
    };
  });

  expenses.forEach((expense) => {
    expense.paidBy.forEach((p) => {
      if (!balances[p.userId]) {
        balances[p.userId] = { userId: p.userId, netPaise: 0, paidPaise: 0, sharePaise: 0 };
      }
      balances[p.userId].paidPaise += p.amountPaise;
      balances[p.userId].netPaise += p.amountPaise;
    });

    expense.splits.forEach((s) => {
      if (!balances[s.userId]) {
        balances[s.userId] = { userId: s.userId, netPaise: 0, paidPaise: 0, sharePaise: 0 };
      }
      balances[s.userId].sharePaise += s.amountPaise;
      balances[s.userId].netPaise -= s.amountPaise;
    });
  });

  return balances;
}

/**
 * Computes direct pairwise debts without cross-person simplification
 * (used when "Simplify group debts" is toggled OFF or for non-group expenses).
 */
export function calculatePairwiseDebts(expenses: Expense[], members: User[]): SimplifiedTransaction[] {
  const userMap = new Map(members.map((m) => [m.id, m]));
  // pairMap key = sorted `${uA}::${uB}` -> signed balance where positive means uA owes uB
  const pairNet = new Map<string, number>();

  const addPairDebt = (fromId: string, toId: string, amountPaise: number) => {
    if (fromId === toId || amountPaise <= 0) return;
    if (fromId < toId) {
      const key = `${fromId}::${toId}`;
      pairNet.set(key, (pairNet.get(key) || 0) + amountPaise);
    } else {
      const key = `${toId}::${fromId}`;
      pairNet.set(key, (pairNet.get(key) || 0) - amountPaise);
    }
  };

  expenses.forEach((expense) => {
    const totalPaid = expense.paidBy.reduce((s, p) => s + p.amountPaise, 0);
    if (totalPaid <= 0) return;

    // Net per participant on this single expense
    const payerMap = new Map<string, number>();
    expense.paidBy.forEach((p) => payerMap.set(p.userId, (payerMap.get(p.userId) || 0) + p.amountPaise));
    const splitMap = new Map<string, number>();
    expense.splits.forEach((s) => splitMap.set(s.userId, (splitMap.get(s.userId) || 0) + s.amountPaise));

    const participants = new Set<string>([...payerMap.keys(), ...splitMap.keys()]);
    const expDebtors: { userId: string; amt: number }[] = [];
    const expCreditors: { userId: string; amt: number }[] = [];

    participants.forEach((uid) => {
      const net = (payerMap.get(uid) || 0) - (splitMap.get(uid) || 0);
      if (net < 0) expDebtors.push({ userId: uid, amt: -net });
      else if (net > 0) expCreditors.push({ userId: uid, amt: net });
    });

    const totalExpCredit = expCreditors.reduce((s, c) => s + c.amt, 0);
    if (totalExpCredit <= 0) return;

    expDebtors.forEach((d) => {
      let remaining = d.amt;
      expCreditors.forEach((c, idx) => {
        const share =
          idx === expCreditors.length - 1
            ? remaining
            : Math.round((d.amt * c.amt) / totalExpCredit);
        const clamped = Math.min(remaining, Math.max(0, share));
        addPairDebt(d.userId, c.userId, clamped);
        remaining -= clamped;
      });
    });
  });

  const transactions: SimplifiedTransaction[] = [];
  pairNet.forEach((val, key) => {
    const rounded = Math.round(val);
    if (rounded === 0) return;
    const [uA, uB] = key.split('::');
    const fromId = rounded > 0 ? uA : uB;
    const toId = rounded > 0 ? uB : uA;
    const fromUser = userMap.get(fromId);
    const toUser = userMap.get(toId);
    transactions.push({
      fromUserId: fromId,
      fromUserName: fromUser?.name || 'Unknown',
      toUserId: toId,
      toUserName: toUser?.name || 'Unknown',
      toUserUpi: toUser?.upiId,
      amountPaise: Math.abs(rounded),
    });
  });

  return transactions;
}

/**
 * Debt Simplification Algorithm (Minimizes transactions).
 * Greedily matches maximum debtor with maximum creditor in O(V log V).
 */
export function simplifyDebts(expenses: Expense[], members: User[]): SimplifiedTransaction[] {
  const balances = calculateBalances(expenses, members);
  const userMap = new Map(members.map((m) => [m.id, m]));

  const debtors: { userId: string; amountPaise: number }[] = [];
  const creditors: { userId: string; amountPaise: number }[] = [];

  Object.values(balances).forEach((b) => {
    const net = Math.round(Number.isFinite(b.netPaise) ? b.netPaise : 0);
    if (net < 0) {
      debtors.push({ userId: b.userId, amountPaise: Math.abs(net) });
    } else if (net > 0) {
      creditors.push({ userId: b.userId, amountPaise: net });
    }
  });

  debtors.sort((a, b) => b.amountPaise - a.amountPaise);
  creditors.sort((a, b) => b.amountPaise - a.amountPaise);

  const transactions: SimplifiedTransaction[] = [];
  let dIdx = 0;
  let cIdx = 0;
  const maxIterations = (debtors.length + creditors.length) * 3 + 10;
  let iterations = 0;

  while (dIdx < debtors.length && cIdx < creditors.length && iterations < maxIterations) {
    iterations++;
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];

    const settlePaise = Math.min(debtor.amountPaise, creditor.amountPaise);
    if (settlePaise >= 1) {
      const fromUser = userMap.get(debtor.userId);
      const toUser = userMap.get(creditor.userId);

      transactions.push({
        fromUserId: debtor.userId,
        fromUserName: fromUser?.name || 'Unknown',
        toUserId: creditor.userId,
        toUserName: toUser?.name || 'Unknown',
        toUserUpi: toUser?.upiId,
        amountPaise: Math.round(settlePaise),
      });

      debtor.amountPaise = Math.round(debtor.amountPaise - settlePaise);
      creditor.amountPaise = Math.round(creditor.amountPaise - settlePaise);
    }

    if (debtor.amountPaise <= 0) dIdx++;
    if (creditor.amountPaise <= 0) cIdx++;
  }

  return transactions;
}

/**
 * Returns transactions for a group respecting its `simplifyDebts` toggle.
 */
export function getGroupTransactions(expenses: Expense[], group: Group): SimplifiedTransaction[] {
  return group.simplifyDebts === false
    ? calculatePairwiseDebts(expenses, group.members)
    : simplifyDebts(expenses, group.members);
}

/**
 * Computes per-friend net balances across all groups AND non-group 1-on-1 expenses.
 */
export function getFriendBalances(
  currentUserId: string,
  expenses: Expense[],
  groups: Group[],
  knownFriends: User[]
): FriendBalanceSummary[] {
  const friendMap = new Map<string, FriendBalanceSummary>();

  const ensureFriend = (u: User) => {
    if (u.id === currentUserId) return;
    if (!friendMap.has(u.id)) {
      friendMap.set(u.id, { friend: u, netPaise: 0, breakdown: [] });
    }
  };

  knownFriends.forEach(ensureFriend);
  groups.forEach((g) => g.members.forEach(ensureFriend));

  const addDelta = (friendId: string, groupId: string, label: string, deltaPaise: number) => {
    if (deltaPaise === 0 || friendId === currentUserId) return;
    const entry = friendMap.get(friendId);
    if (!entry) return;
    entry.netPaise += deltaPaise;
    const existing = entry.breakdown.find((b) => b.groupId === groupId);
    if (existing) {
      existing.netPaise += deltaPaise;
    } else {
      entry.breakdown.push({ groupId, label, netPaise: deltaPaise });
    }
  };

  // 1. Group transactions (simplified or pairwise per group setting)
  groups.forEach((group) => {
    const gExpenses = expenses.filter((e) => e.groupId === group.id);
    const txs = getGroupTransactions(gExpenses, group);
    txs.forEach((tx) => {
      if (tx.toUserId === currentUserId) {
        addDelta(tx.fromUserId, group.id, group.name, tx.amountPaise);
      } else if (tx.fromUserId === currentUserId) {
        addDelta(tx.toUserId, group.id, group.name, -tx.amountPaise);
      }
    });
  });

  // 2. Non-group 1-on-1 / direct friend expenses
  const nonGroupExpenses = expenses.filter((e) => e.groupId === 'non_group');
  const allUsersForPairwise = Array.from(friendMap.values()).map((v) => v.friend);
  const nonGroupTxs = calculatePairwiseDebts(nonGroupExpenses, allUsersForPairwise);
  nonGroupTxs.forEach((tx) => {
    if (tx.toUserId === currentUserId) {
      addDelta(tx.fromUserId, 'non_group', 'Non-group expenses', tx.amountPaise);
    } else if (tx.fromUserId === currentUserId) {
      addDelta(tx.toUserId, 'non_group', 'Non-group expenses', -tx.amountPaise);
    }
  });

  // Clean zeroed breakdown lines
  return Array.from(friendMap.values()).map((summary) => ({
    ...summary,
    breakdown: summary.breakdown.filter((b) => b.netPaise !== 0),
  }));
}

/**
 * Computes overall totals for a specific user across groups and non-group expenses:
 * totalOwedPaise (what other people owe this user)
 * totalOwePaise (what this user owes to other people)
 * netPaise
 */
export function getUserOverallBalance(
  userId: string,
  expenses: Expense[],
  groups: Group[],
  friends: User[] = []
) {
  let totalNetPaise = 0;
  let totalOwedPaise = 0;
  let totalOwePaise = 0;

  if (friends.length > 0) {
    const summaries = getFriendBalances(userId, expenses, groups, friends);
    summaries.forEach((s) => {
      if (s.netPaise > 0) totalOwedPaise += s.netPaise;
      else if (s.netPaise < 0) totalOwePaise += Math.abs(s.netPaise);
      totalNetPaise += s.netPaise;
    });
    return {
      netPaise: totalNetPaise,
      totalOwedPaise,
      totalOwePaise,
    };
  }

  groups.forEach((group) => {
    const groupExpenses = expenses.filter((e) => e.groupId === group.id);
    const balances = calculateBalances(groupExpenses, group.members);
    const userBal = balances[userId]?.netPaise || 0;

    if (userBal > 0) {
      totalOwedPaise += userBal;
    } else if (userBal < 0) {
      totalOwePaise += Math.abs(userBal);
    }
    totalNetPaise += userBal;
  });

  return {
    netPaise: totalNetPaise,
    totalOwedPaise,
    totalOwePaise,
  };
}
