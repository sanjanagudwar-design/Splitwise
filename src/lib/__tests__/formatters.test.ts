import { describe, it, expect } from 'vitest';
import { formatCurrency, formatPaise, rupeesToPaise, paiseToRupees } from '../formatters';

describe('formatters - Indian Rupee & Integer Paise conversion', () => {
  it('converts rupees to integer paise accurately without float loss', () => {
    expect(rupeesToPaise(100)).toBe(10000);
    expect(rupeesToPaise(100.5)).toBe(10050);
    expect(rupeesToPaise(0.33)).toBe(33);
    expect(rupeesToPaise(1299.99)).toBe(129999);
  });

  it('converts paise to rupees accurately', () => {
    expect(paiseToRupees(10000)).toBe(100);
    expect(paiseToRupees(10050)).toBe(100.5);
    expect(paiseToRupees(1)).toBe(0.01);
  });

  it('formats rupees to en-IN currency symbol string', () => {
    const formatted = formatCurrency(1250);
    expect(formatted).toContain('₹');
    expect(formatted).toContain('1,250');
  });

  it('formats paise directly into rupee display string', () => {
    const formatted = formatPaise(50000); // ₹500
    expect(formatted).toContain('₹');
    expect(formatted).toContain('500');
  });
});
