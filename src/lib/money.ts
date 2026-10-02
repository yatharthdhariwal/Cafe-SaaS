/**
 * Money Utility Library
 * 
 * WHY:
 * Floating point arithmetic in JavaScript introduces rounding errors (e.g. 0.1 + 0.2 !== 0.3).
 * To guarantee 100% financial accuracy for invoices, taxes, and payment gateways like Razorpay,
 * all monetary amounts are strictly computed and stored as integer PAISE (1 INR = 100 Paise).
 * Conversion to rupees occurs only at the UI display boundary.
 */

/**
 * Formats integer Paise into a human-readable Indian Rupee string (e.g. 24000 -> "₹240.00" or "₹240").
 */
export function formatPaiseToRupees(paise: number, showDecimals: boolean = false): string {
  if (isNaN(paise)) return '₹0';
  const rupees = paise / 100;
  
  if (!showDecimals && rupees % 1 === 0) {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(rupees);
  }

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Calculates tax in Paise given subtotal and tax percentage rate.
 * Uses Math.round to preserve integer paise precision.
 */
export function calculateTaxInPaise(subtotalInPaise: number, taxRatePercent: number): number {
  return Math.round((subtotalInPaise * taxRatePercent) / 100);
}
