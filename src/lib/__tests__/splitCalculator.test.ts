import { describe, it, expect } from 'vitest';
import { calculateSplits } from '../splitCalculator';
import { simplifyDebts, calculateBalances } from '../balanceUtils';
import { type Expense, type User } from '../../api/mockData';

describe('splitCalculator - Exact Paise and Fair Distribution', () => {
  it('splits ₹100.00 (10000 paise) equally among 3 users with exact paise conservation', () => {
    const totalPaise = 10000;
    const memberIds = ['u1', 'u2', 'u3'];
    const result = calculateSplits(totalPaise, memberIds, 'equal');

    expect(result.isValid).toBe(true);
    expect(result.splits).toHaveLength(3);

    // Sum must equal 10000 paise exactly
    const sum = result.splits.reduce((acc, s) => acc + s.amountPaise, 0);
    expect(sum).toBe(10000);

    // Remainder 10000 % 3 = 1 paise allocated to the first user
    expect(result.splits[0].amountPaise).toBe(3334);
    expect(result.splits[1].amountPaise).toBe(3333);
    expect(result.splits[2].amountPaise).toBe(3333);
  });

  it('splits ₹500.00 (50000 paise) equally among 7 users without losing a single paise', () => {
    const totalPaise = 50000;
    const memberIds = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7'];
    const result = calculateSplits(totalPaise, memberIds, 'equal');

    expect(result.isValid).toBe(true);
    const sum = result.splits.reduce((acc, s) => acc + s.amountPaise, 0);
    expect(sum).toBe(50000);

    expect(result.splits[0].amountPaise).toBe(7143);
    expect(result.splits[5].amountPaise).toBe(7143);
    expect(result.splits[6].amountPaise).toBe(7142);
  });

  it('validates exact split and reports mismatch when amounts do not sum to total', () => {
    const totalPaise = 200000; // ₹2000.00
    const memberIds = ['u1', 'u2'];

    // Mismatched: only 150000 allocated
    const badResult = calculateSplits(totalPaise, memberIds, 'exact', {
      u1: 100000,
      u2: 50000,
    });
    expect(badResult.isValid).toBe(false);
    expect(badResult.remainingPaise).toBe(50000);

    // Matching: 120000 + 80000 = 200000
    const goodResult = calculateSplits(totalPaise, memberIds, 'exact', {
      u1: 120000,
      u2: 80000,
    });
    expect(goodResult.isValid).toBe(true);
    expect(goodResult.remainingPaise).toBe(0);
  });

  it('splits by shares (e.g. 2:1:1 ratio) and distributes leftover paise', () => {
    const totalPaise = 100000; // ₹1000.00
    const memberIds = ['u1', 'u2', 'u3'];
    const result = calculateSplits(totalPaise, memberIds, 'shares', {
      u1: 2,
      u2: 1,
      u3: 1,
    });

    expect(result.isValid).toBe(true);
    const sum = result.splits.reduce((acc, s) => acc + s.amountPaise, 0);
    expect(sum).toBe(100000);
    expect(result.splits[0].amountPaise).toBe(50000);
    expect(result.splits[1].amountPaise).toBe(25000);
    expect(result.splits[2].amountPaise).toBe(25000);
  });

  it('splits by percentage and validates 100% total', () => {
    const totalPaise = 150000; // ₹1500.00
    const memberIds = ['u1', 'u2'];
    const result = calculateSplits(totalPaise, memberIds, 'percentage', {
      u1: 60,
      u2: 40,
    });

    expect(result.isValid).toBe(true);
    expect(result.splits[0].amountPaise).toBe(90000);
    expect(result.splits[1].amountPaise).toBe(60000);
  });
});

describe('simplifyDebts - Algorithm and Edge Cases', () => {
  const users: User[] = [
    { id: 'u1', name: 'Alice', email: 'alice@test.com', avatarColor: 'bg-indigo-600', upiId: 'alice@okaxis' },
    { id: 'u2', name: 'Bob', email: 'bob@test.com', avatarColor: 'bg-emerald-600', upiId: 'bob@okaxis' },
    { id: 'u3', name: 'Charlie', email: 'charlie@test.com', avatarColor: 'bg-amber-600', upiId: 'charlie@okaxis' },
  ];

  it('resolves circular debt (A owes B, B owes C, C owes A) with 0 transactions when balanced', () => {
    // Alice paid ₹300 split equally among A, B, C (B owes 100, C owes 100 to A)
    // Bob paid ₹300 split equally among A, B, C (A owes 100, C owes 100 to B)
    // Charlie paid ₹300 split equally among A, B, C (A owes 100, B owes 100 to C)
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        description: 'Dinner by Alice',
        amountPaise: 30000,
        category: 'Food',
        date: '2026-11-20',
        paidBy: [{ userId: 'u1', amountPaise: 30000 }],
        splits: [
          { userId: 'u1', amountPaise: 10000 },
          { userId: 'u2', amountPaise: 10000 },
          { userId: 'u3', amountPaise: 10000 },
        ],
        splitType: 'equal',
        createdAt: '2026-11-20T10:00:00Z',
      },
      {
        id: 'e2',
        groupId: 'g1',
        description: 'Lunch by Bob',
        amountPaise: 30000,
        category: 'Food',
        date: '2026-11-21',
        paidBy: [{ userId: 'u2', amountPaise: 30000 }],
        splits: [
          { userId: 'u1', amountPaise: 10000 },
          { userId: 'u2', amountPaise: 10000 },
          { userId: 'u3', amountPaise: 10000 },
        ],
        splitType: 'equal',
        createdAt: '2026-11-21T10:00:00Z',
      },
      {
        id: 'e3',
        groupId: 'g1',
        description: 'Cab by Charlie',
        amountPaise: 30000,
        category: 'Transport',
        date: '2026-11-22',
        paidBy: [{ userId: 'u3', amountPaise: 30000 }],
        splits: [
          { userId: 'u1', amountPaise: 10000 },
          { userId: 'u2', amountPaise: 10000 },
          { userId: 'u3', amountPaise: 10000 },
        ],
        splitType: 'equal',
        createdAt: '2026-11-22T10:00:00Z',
      },
    ];

    const balances = calculateBalances(expenses, users);
    expect(balances['u1'].netPaise).toBe(0);
    expect(balances['u2'].netPaise).toBe(0);
    expect(balances['u3'].netPaise).toBe(0);

    const transactions = simplifyDebts(expenses, users);
    // Everyone is settled up! Zero transfers needed!
    expect(transactions).toHaveLength(0);
  });

  it('reduces chain debt A -> B -> C into a single direct payment A -> C', () => {
    // Charlie paid ₹600 for Alice and Bob (each ₹300)
    // Alice paid ₹300 for Bob
    const expenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        description: 'Charlie paid for Alice and Bob',
        amountPaise: 60000,
        category: 'General',
        date: '2026-11-20',
        paidBy: [{ userId: 'u3', amountPaise: 60000 }],
        splits: [
          { userId: 'u1', amountPaise: 30000 },
          { userId: 'u2', amountPaise: 30000 },
        ],
        splitType: 'exact',
        createdAt: '2026-11-20T10:00:00Z',
      },
      {
        id: 'e2',
        groupId: 'g1',
        description: 'Alice paid for Bob',
        amountPaise: 30000,
        category: 'General',
        date: '2026-11-21',
        paidBy: [{ userId: 'u1', amountPaise: 30000 }],
        splits: [{ userId: 'u2', amountPaise: 30000 }],
        splitType: 'exact',
        createdAt: '2026-11-21T10:00:00Z',
      },
    ];

    const balances = calculateBalances(expenses, users);
    // Alice: paid 30000, owes 30000 => Net = 0
    // Bob: paid 0, owes 60000 => Net = -60000
    // Charlie: paid 60000, owes 0 => Net = +60000
    expect(balances['u1'].netPaise).toBe(0);
    expect(balances['u2'].netPaise).toBe(-60000);
    expect(balances['u3'].netPaise).toBe(60000);

    const simplified = simplifyDebts(expenses, users);
    // Only 1 transaction: Bob pays Charlie ₹600 directly! (Alice is bypassed completely)
    expect(simplified).toHaveLength(1);
    expect(simplified[0].fromUserId).toBe('u2');
    expect(simplified[0].toUserId).toBe('u3');
    expect(simplified[0].amountPaise).toBe(60000);
  });
});
