import { describe, it, expect } from 'vitest';
import { calculateSplits } from '../splitCalculator';
import {
  simplifyDebts,
  calculateBalances,
  getUserOverallBalance,
  getFriendBalances,
  getGroupTransactions,
} from '../balanceUtils';
import { type Expense, type Group, type User } from '../../api/mockData';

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

  it('guarantees remainder paise distribution when remainder > sortedIndices.length [LOG-01 fix]', () => {
    // 2 users with 50% / 50% split of 10003 paise (₹100.03)
    // 50% of 10003 = 5001 paise each => 10002 paise allocated, remainder = 1 paise
    const totalPaise = 10003;
    const memberIds = ['u1', 'u2'];
    const result = calculateSplits(totalPaise, memberIds, 'percentage', {
      u1: 50,
      u2: 50,
    });

    expect(result.isValid).toBe(true);
    const sum = result.splits.reduce((acc, s) => acc + s.amountPaise, 0);
    expect(sum).toBe(10003); // Total must match down to the exact single paise
  });

  it('respects explicit 0 shares instead of defaulting 0 to 1', () => {
    const result = calculateSplits(10000, ['u1', 'u2', 'u3'], 'shares', {
      u1: 3,
      u2: 0,
      u3: 1,
    });

    expect(result.isValid).toBe(true);
    expect(result.splits.find((s) => s.userId === 'u2')?.amountPaise).toBe(0);
    expect(result.splits.find((s) => s.userId === 'u1')?.amountPaise).toBe(7500);
    expect(result.splits.find((s) => s.userId === 'u3')?.amountPaise).toBe(2500);
  });

  it('returns invalid safely when total amount is 0, negative, or NaN', () => {
    expect(calculateSplits(0, ['u1', 'u2'], 'equal').isValid).toBe(false);
    expect(calculateSplits(-500, ['u1', 'u2'], 'equal').isValid).toBe(false);
    expect(calculateSplits(Number.NaN, ['u1', 'u2'], 'equal').isValid).toBe(false);
    expect(calculateSplits(1000, ['u1', 'u2'], 'shares', { u1: 0, u2: 0 }).isValid).toBe(false);
  });

  it('splits by +/- adjustment on top of equal pool while conserving exact paise', () => {
    // ₹1,000 (100000 paise) among 3 users where u1 had an extra ₹100 (10000p) drink
    // Pool = 90000 => 30000 base each => u1 = 40000, u2 = 30000, u3 = 30000
    const res = calculateSplits(100000, ['u1', 'u2', 'u3'], 'adjustment', {
      u1: 10000,
      u2: 0,
      u3: 0,
    });
    expect(res.isValid).toBe(true);
    expect(res.splits.find((s) => s.userId === 'u1')?.amountPaise).toBe(40000);
    expect(res.splits.find((s) => s.userId === 'u2')?.amountPaise).toBe(30000);
    expect(res.splits.reduce((s, i) => s + i.amountPaise, 0)).toBe(100000);
  });
});

describe('simplifyDebts - Zero-Sum Invariant & Mathematical Soundness', () => {
  const users: User[] = [
    { id: 'u1', name: 'Alice', email: 'alice@test.com', avatarColor: 'bg-indigo-600', upiId: 'alice@okaxis' },
    { id: 'u2', name: 'Bob', email: 'bob@test.com', avatarColor: 'bg-emerald-600', upiId: 'bob@okaxis' },
    { id: 'u3', name: 'Charlie', email: 'charlie@test.com', avatarColor: 'bg-amber-600', upiId: 'charlie@okaxis' },
    { id: 'u4', name: 'Divya', email: 'divya@test.com', avatarColor: 'bg-purple-600', upiId: 'divya@okaxis' },
  ];

  it('strictly satisfies the Zero-Sum Invariant: sum of all net balances across group is ALWAYS 0', () => {
    const complexExpenses: Expense[] = [
      {
        id: 'e1',
        groupId: 'g1',
        description: 'Villa Stay',
        amountPaise: 450000,
        category: 'Travel',
        date: '2026-11-20',
        paidBy: [
          { userId: 'u1', amountPaise: 300000 },
          { userId: 'u2', amountPaise: 150000 },
        ],
        splits: [
          { userId: 'u1', amountPaise: 112500 },
          { userId: 'u2', amountPaise: 112500 },
          { userId: 'u3', amountPaise: 112500 },
          { userId: 'u4', amountPaise: 112500 },
        ],
        splitType: 'equal',
        createdAt: '2026-11-20T10:00:00Z',
      },
      {
        id: 'e2',
        groupId: 'g1',
        description: 'Groceries',
        amountPaise: 87431, // Prime/odd number of paise
        category: 'Groceries',
        date: '2026-11-21',
        paidBy: [{ userId: 'u3', amountPaise: 87431 }],
        splits: [
          { userId: 'u1', amountPaise: 21858 },
          { userId: 'u2', amountPaise: 21858 },
          { userId: 'u3', amountPaise: 21858 },
          { userId: 'u4', amountPaise: 21857 },
        ],
        splitType: 'equal',
        createdAt: '2026-11-21T10:00:00Z',
      },
    ];

    const balances = calculateBalances(complexExpenses, users);
    const sumOfNetBalances = Object.values(balances).reduce((sum, b) => sum + b.netPaise, 0);

    // Fundamental double-entry accounting identity
    expect(sumOfNetBalances).toBe(0);

    // Simplified transfers must completely settle all positive and negative net balances
    const simplified = simplifyDebts(complexExpenses, users);
    expect(simplified.length).toBeLessThanOrEqual(users.length - 1); // Graph theorem: ≤ V - 1 edges
  });
});

describe('simplifyDebts - Algorithm and Edge Cases', () => {
  const threeUsers: User[] = [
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

    const balances = calculateBalances(expenses, threeUsers);
    expect(balances['u1'].netPaise).toBe(0);
    expect(balances['u2'].netPaise).toBe(0);
    expect(balances['u3'].netPaise).toBe(0);

    const transactions = simplifyDebts(expenses, threeUsers);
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

    const balances = calculateBalances(expenses, threeUsers);
    // Alice: paid 30000, owes 30000 => Net = 0
    // Bob: paid 0, owes 60000 => Net = -60000
    // Charlie: paid 60000, owes 0 => Net = +60000
    expect(balances['u1'].netPaise).toBe(0);
    expect(balances['u2'].netPaise).toBe(-60000);
    expect(balances['u3'].netPaise).toBe(60000);

    const simplified = simplifyDebts(expenses, threeUsers);
    // Only 1 transaction: Bob pays Charlie ₹600 directly! (Alice is bypassed completely)
    expect(simplified).toHaveLength(1);
    expect(simplified[0].fromUserId).toBe('u2');
    expect(simplified[0].toUserId).toBe('u3');
    expect(simplified[0].amountPaise).toBe(60000);
  });

  it('does not drop sub-50 paise debts in simplifyDebts so single-paise accuracy holds', () => {
    const expenses: Expense[] = [
      {
        id: 'e_small',
        groupId: 'g1',
        description: 'Candy Split',
        amountPaise: 90, // ₹0.90 paid by Charlie, split 3 ways (30p each)
        category: 'Food',
        date: '2026-12-01',
        paidBy: [{ userId: 'u3', amountPaise: 90 }],
        splits: [
          { userId: 'u1', amountPaise: 30 },
          { userId: 'u2', amountPaise: 30 },
          { userId: 'u3', amountPaise: 30 },
        ],
        splitType: 'equal',
        createdAt: '2026-12-01T10:00:00Z',
      },
    ];

    const simplified = simplifyDebts(expenses, threeUsers);
    const totalSettled = simplified.reduce((acc, tx) => acc + tx.amountPaise, 0);
    expect(simplified).toHaveLength(2);
    expect(totalSettled).toBe(60);
  });

  it('computes getUserOverallBalance accurately across multiple groups', () => {
    const groups: Group[] = [
      { id: 'g1', name: 'Trip', category: 'Trip', members: threeUsers, createdAt: '', currency: 'INR' },
      { id: 'g2', name: 'Flat', category: 'Apartment', members: threeUsers, createdAt: '', currency: 'INR' },
    ];
    const expenses: Expense[] = [
      {
        id: 'eg1',
        groupId: 'g1',
        description: 'Cab',
        amountPaise: 30000,
        category: 'Transport',
        date: '2026-12-01',
        paidBy: [{ userId: 'u1', amountPaise: 30000 }],
        splits: [
          { userId: 'u1', amountPaise: 10000 },
          { userId: 'u2', amountPaise: 10000 },
          { userId: 'u3', amountPaise: 10000 },
        ],
        splitType: 'equal',
        createdAt: '',
      },
      {
        id: 'eg2',
        groupId: 'g2',
        description: 'Wifi',
        amountPaise: 15000,
        category: 'Utilities',
        date: '2026-12-01',
        paidBy: [{ userId: 'u2', amountPaise: 15000 }],
        splits: [
          { userId: 'u1', amountPaise: 5000 },
          { userId: 'u2', amountPaise: 5000 },
          { userId: 'u3', amountPaise: 5000 },
        ],
        splitType: 'equal',
        createdAt: '',
      },
    ];

    const overallU1 = getUserOverallBalance('u1', expenses, groups);
    expect(overallU1.totalOwedPaise).toBe(20000);
    expect(overallU1.totalOwePaise).toBe(5000);
    expect(overallU1.netPaise).toBe(15000);
  });

  it('computes getFriendBalances across groups + non_group and honors simplifyDebts toggle', () => {
    const groups: Group[] = [
      { id: 'g1', name: 'Trip', category: 'Trip', members: threeUsers, simplifyDebts: true, createdAt: '', currency: 'INR' },
    ];
    const expenses: Expense[] = [
      {
        id: 'ec1',
        groupId: 'g1',
        description: 'Dinner',
        amountPaise: 30000,
        category: 'Food',
        date: '2026-12-01',
        paidBy: [{ userId: 'u1', amountPaise: 30000 }],
        splits: [
          { userId: 'u1', amountPaise: 10000 },
          { userId: 'u2', amountPaise: 10000 },
          { userId: 'u3', amountPaise: 10000 },
        ],
        splitType: 'equal',
        createdAt: '',
      },
      {
        id: 'eng1',
        groupId: 'non_group',
        description: 'Coffee 1-on-1',
        amountPaise: 4000,
        category: 'Food',
        date: '2026-12-02',
        paidBy: [{ userId: 'u2', amountPaise: 4000 }],
        splits: [
          { userId: 'u1', amountPaise: 2000 },
          { userId: 'u2', amountPaise: 2000 },
        ],
        splitType: 'equal',
        createdAt: '',
      },
    ];

    const summaries = getFriendBalances('u1', expenses, groups, threeUsers);
    const bob = summaries.find((s) => s.friend.id === 'u2');
    // Bob owes 10000 in g1, u1 owes Bob 2000 in non_group => net +8000 owed to u1
    expect(bob?.netPaise).toBe(8000);
    expect(bob?.breakdown).toHaveLength(2);

    const simplified = getGroupTransactions(expenses.filter((e) => e.groupId === 'g1'), groups[0]);
    expect(simplified).toHaveLength(2);
    const pairwise = getGroupTransactions(expenses.filter((e) => e.groupId === 'g1'), {
      ...groups[0],
      simplifyDebts: false,
    });
    expect(pairwise).toHaveLength(2);
  });
});
