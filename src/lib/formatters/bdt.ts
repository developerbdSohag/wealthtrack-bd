/**
 * Formats a numeric amount using Bangladeshi Taka (BDT) Lakh/Crore (3-2-2) grouping.
 */
export function formatBDT(
  amount: number,
  options: { showDecimals?: boolean; currencySymbol?: string } = {}
): string {
  const { showDecimals = false, currencySymbol = "৳" } = options;
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(Math.abs(safeAmount));

  return `${safeAmount < 0 ? "-" : ""}${currencySymbol}${formatted}`;
}

/**
 * Formats large BDT numbers into compact Bangladeshi units (Crore / Lakh / K).
 */
export function formatCompactBDT(amount: number, currencySymbol = "৳"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safeAmount);
  const sign = safeAmount < 0 ? "-" : "";

  if (abs >= 1_00_00_000) {
    return `${sign}${currencySymbol}${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}${currencySymbol}${(abs / 1_00_000).toFixed(2)} L`;
  }
  if (abs >= 1_000) {
    return `${sign}${currencySymbol}${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${currencySymbol}${abs.toFixed(0)}`;
}
