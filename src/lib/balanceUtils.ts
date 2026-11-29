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

/**
 * Calculates net balances for all members across provided expenses.
 */
export function calculateBalances(expenses: Expense[], members: User[]): Record<string, UserBalance> {
  const balances: Record<string, UserBalance> = {};

  // Initialize for all members
  members.forEach((m) => {
    balances[m.id] = {
      userId: m.id,
      netPaise: 0,
      paidPaise: 0,
      sharePaise: 0,
    };
  });

  expenses.forEach((expense) => {
    // Credit payers
    expense.paidBy.forEach((p) => {
      if (!balances[p.userId]) {
        balances[p.userId] = { userId: p.userId, netPaise: 0, paidPaise: 0, sharePaise: 0 };
      }
      balances[p.userId].paidPaise += p.amountPaise;
      balances[p.userId].netPaise += p.amountPaise;
    });

    // Debit split participants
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
 * Computes overall totals for a specific user:
 * totalOwedPaise (what other people owe this user)
 * totalOwePaise (what this user owes to other people)
 * netBalancePaise
 */
export function getUserOverallBalance(userId: string, expenses: Expense[], groups: Group[]) {
  let totalNetPaise = 0;
  let totalOwedPaise = 0;
  let totalOwePaise = 0;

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

/**
 * Debt Simplification Algorithm (Minimizes transactions).
 * Greedily matches maximum debtor with maximum creditor using two heaps/sorted lists.
 */
export function simplifyDebts(expenses: Expense[], members: User[]): SimplifiedTransaction[] {
  const balances = calculateBalances(expenses, members);
  const userMap = new Map(members.map((m) => [m.id, m]));

  const debtors: { userId: string; amountPaise: number }[] = [];
  const creditors: { userId: string; amountPaise: number }[] = [];

  Object.values(balances).forEach((b) => {
    if (b.netPaise < -50) {
      // owes more than 50 paise
      debtors.push({ userId: b.userId, amountPaise: Math.abs(b.netPaise) });
    } else if (b.netPaise > 50) {
      // is owed more than 50 paise
      creditors.push({ userId: b.userId, amountPaise: b.netPaise });
    }
  });

  // Sort descending
  debtors.sort((a, b) => b.amountPaise - a.amountPaise);
  creditors.sort((a, b) => b.amountPaise - a.amountPaise);

  const transactions: SimplifiedTransaction[] = [];
  let dIdx = 0;
  let cIdx = 0;

  while (dIdx < debtors.length && cIdx < creditors.length) {
    const debtor = debtors[dIdx];
    const creditor = creditors[cIdx];

    const settlePaise = Math.min(debtor.amountPaise, creditor.amountPaise);
    if (settlePaise > 0) {
      const fromUser = userMap.get(debtor.userId);
      const toUser = userMap.get(creditor.userId);

      transactions.push({
        fromUserId: debtor.userId,
        fromUserName: fromUser?.name || 'Unknown',
        toUserId: creditor.userId,
        toUserName: toUser?.name || 'Unknown',
        toUserUpi: toUser?.upiId,
        amountPaise: settlePaise,
      });

      debtor.amountPaise -= settlePaise;
      creditor.amountPaise -= settlePaise;
    }

    if (debtor.amountPaise === 0) dIdx++;
    if (creditor.amountPaise === 0) cIdx++;
  }

  return transactions;
}
