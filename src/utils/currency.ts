const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const FREE_SHIPPING_THRESHOLD = 4999;
export const STANDARD_SHIPPING_FEE = 199;
export const EXPRESS_SHIPPING_FEE = 399;
export const SAME_DAY_SHIPPING_FEE = 699;

export function formatINR(amount: number, forceDecimals?: boolean): string {
  const safe = Number.isFinite(amount) ? Math.round(amount * 100) / 100 : 0;
  const hasFraction = Math.abs(safe - Math.round(safe)) > 0.001;
  if (forceDecimals === true || (forceDecimals === undefined && hasFraction)) {
    return inrDecimalFormatter.format(safe);
  }
  return inrWholeFormatter.format(Math.round(safe));
}
