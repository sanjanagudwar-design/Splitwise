import { describe, it, expect } from 'vitest';
import { calculateSplits } from '../splitCalculator';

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

    // 50000 / 7 = 7142 remainder 6
    // First 6 members get 7143, 7th gets 7142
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
