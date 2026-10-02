import { describe, it, expect } from 'vitest';
import { formatPaiseToRupees, calculateTaxInPaise } from '../lib/money';

describe('Paise Currency Calculations', () => {
  it('correctly formats Paise to Indian Rupees', () => {
    expect(formatPaiseToRupees(24000)).toBe('₹240');
    expect(formatPaiseToRupees(24050, true)).toBe('₹240.50');
    expect(formatPaiseToRupees(0)).toBe('₹0');
  });

  it('calculates tax accurately in integer Paise with rounding', () => {
    // 5% of 24000 paise (₹240) = 1200 paise (₹12.00)
    const tax1 = calculateTaxInPaise(24000, 5.0);
    expect(tax1).toBe(1200);

    // 5% of 35000 paise (₹350) = 1750 paise (₹17.50)
    const tax2 = calculateTaxInPaise(35000, 5.0);
    expect(tax2).toBe(1750);

    // 5% of 1999 paise (₹19.99) = 99.95 -> 100 paise (₹1.00)
    const tax3 = calculateTaxInPaise(1999, 5.0);
    expect(tax3).toBe(100);
  });
});
