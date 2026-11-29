const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/**
 * Format currency given an amount in Rupees.
 */
export function formatCurrency(amountInRupees: number): string {
  return inrFormatter.format(amountInRupees);
}

/**
 * Format integer paise into Indian Rupee currency string.
 * Example: 125050 paise -> ₹1,250.50
 */
export function formatPaise(paise: number): string {
  return inrFormatter.format(paise / 100);
}

/**
 * Convert rupees to integer paise.
 */
export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/**
 * Convert integer paise to rupees.
 */
export function paiseToRupees(paise: number): number {
  return paise / 100;
}
