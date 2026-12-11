import { describe, expect, it } from 'vitest';
import {
  calculateBalances,
  calculatePairwiseDebts,
  getFriendBalances,
  getGroupTransactions,
  getUserOverallBalance,
  simplifyDebts,
} from '../balanceUtils';
import { type Expense, type Group, type User } from '../../api/mockData';

const users: User[] = [
  { id: 'u1', name: 'Asha', email: 'asha@example.com', avatarColor: 'bg-teal-600', upiId: 'asha@okaxis' },
  { id: 'u2', name: 'Bikram', email: 'bikram@example.com', avatarColor: 'bg-emerald-600', upiId: 'bikram@oksbi' },
  { id: 'u3', name: 'Charu', email: 'charu@example.com', avatarColor: 'bg-amber-600', upiId: 'charu@paytm' },
];

function makeExpense(partial: Partial<Expense> & Pick<Expense, 'id' | 'groupId' | 'amountPaise' | 'paidBy' | 'splits'>): Expense {
  return {
    description: 'Test expense',
    category: 'Food',
    date: '2026-12-11',
    splitType: 'equal',
    createdAt: '2026-12-11T10:00:00Z',
    ...partial,
  };
}

describe('balanceUtils', () => {
  it('computes exact zero-sum net balances for multi-payer expenses', () => {
    const exp = makeExpense({
      id: 'e1',
      groupId: 'g1',
      amountPaise: 30000,
      paidBy: [
        { userId: 'u1', amountPaise: 20000 },
        { userId: 'u2', amountPaise: 10000 },
      ],
      splits: [
        { userId: 'u1', amountPaise: 10000 },
        { userId: 'u2', amountPaise: 10000 },
        { userId: 'u3', amountPaise: 10000 },
      ],
    });

    const balances = calculateBalances([exp], users);
    expect(balances.u1.netPaise).toBe(10000);
    expect(balances.u2.netPaise).toBe(0);
    expect(balances.u3.netPaise).toBe(-10000);

    const netSum = Object.values(balances).reduce((sum, b) => sum + b.netPaise, 0);
    expect(netSum).toBe(0);
  });

  it('preserves sub-rupee paise amounts under 50 paise when simplifying debts', () => {
    const exp = makeExpense({
      id: 'e2',
      groupId: 'g1',
      amountPaise: 100, // ₹1.00 split among 3 => 34, 33, 33 paise
      paidBy: [{ userId: 'u1', amountPaise: 100 }],
      splits: [
        { userId: 'u1', amountPaise: 34 },
        { userId: 'u2', amountPaise: 33 },
        { userId: 'u3', amountPaise: 33 },
      ],
    });

    const txs = simplifyDebts([exp], users);
    expect(txs).toHaveLength(2);
    expect(txs.every((tx) => tx.toUserId === 'u1' && tx.amountPaise === 33)).toBe(true);
  });

  it('respects simplifyDebts toggle between simplified and raw pairwise transactions', () => {
    // u2 owes u1 ₹100; u3 owes u2 ₹100 -> simplifies to u3 pays u1 ₹100
    const expenses: Expense[] = [
      makeExpense({
        id: 'e3',
        groupId: 'g1',
        amountPaise: 20000,
        paidBy: [{ userId: 'u1', amountPaise: 20000 }],
        splits: [
          { userId: 'u1', amountPaise: 10000 },
          { userId: 'u2', amountPaise: 10000 },
        ],
      }),
      makeExpense({
        id: 'e4',
        groupId: 'g1',
        amountPaise: 20000,
        paidBy: [{ userId: 'u2', amountPaise: 20000 }],
        splits: [
          { userId: 'u2', amountPaise: 10000 },
          { userId: 'u3', amountPaise: 10000 },
        ],
      }),
    ];

    const simplifiedGroup: Group = {
      id: 'g1',
      name: 'Trip',
      category: 'Trip',
      members: users,
      simplifyDebts: true,
      createdAt: '2026-12-11T10:00:00Z',
      currency: 'INR',
    };
    const pairwiseGroup: Group = { ...simplifiedGroup, simplifyDebts: false };

    const simplifiedTxs = getGroupTransactions(expenses, simplifiedGroup);
    expect(simplifiedTxs).toHaveLength(1);
    expect(simplifiedTxs[0]).toMatchObject({
      fromUserId: 'u3',
      toUserId: 'u1',
      amountPaise: 10000,
    });

    const pairwiseTxs = getGroupTransactions(expenses, pairwiseGroup);
    expect(pairwiseTxs).toHaveLength(2);
    expect(calculatePairwiseDebts(expenses, users)).toHaveLength(2);
  });

  it('aggregates both group and non_group 1-on-1 balances in getFriendBalances and getUserOverallBalance', () => {
    const group: Group = {
      id: 'g1',
      name: 'Flat',
      category: 'Apartment',
      members: [users[0], users[1]],
      simplifyDebts: true,
      createdAt: '2026-12-11T10:00:00Z',
      currency: 'INR',
    };

    const expenses: Expense[] = [
      makeExpense({
        id: 'e5',
        groupId: 'g1',
        amountPaise: 10000,
        paidBy: [{ userId: 'u1', amountPaise: 10000 }],
        splits: [
          { userId: 'u1', amountPaise: 5000 },
          { userId: 'u2', amountPaise: 5000 },
        ],
      }),
      makeExpense({
        id: 'e6',
        groupId: 'non_group',
        amountPaise: 4000,
        paidBy: [{ userId: 'u3', amountPaise: 4000 }],
        splits: [
          { userId: 'u1', amountPaise: 2000 },
          { userId: 'u3', amountPaise: 2000 },
        ],
      }),
    ];

    const summaries = getFriendBalances('u1', expenses, [group], [users[1], users[2]]);
    const bikram = summaries.find((s) => s.friend.id === 'u2');
    const charu = summaries.find((s) => s.friend.id === 'u3');

    expect(bikram?.netPaise).toBe(5000);
    expect(charu?.netPaise).toBe(-2000);

    const overall = getUserOverallBalance('u1', expenses, [group], [users[1], users[2]]);
    expect(overall).toEqual({
      totalOwedPaise: 5000,
      totalOwePaise: 2000,
      netPaise: 3000,
    });
  });
});
