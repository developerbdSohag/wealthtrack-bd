export interface LoanEmiResult {
  monthlyEmi: number;
  totalPayment: number;
  totalInterest: number;
  principalRatioPct: number;
}

/**
 * Calculates reducing-balance monthly EMI for bank/home/car/personal loans.
 */
export function calculateLoanEmi(
  principal: number,
  annualRatePct: number,
  tenureMonths: number
): LoanEmiResult {
  const P = Math.max(0, principal);
  const n = Math.max(1, Math.round(tenureMonths));
  const r = Math.max(0, annualRatePct) / 100 / 12;

  if (P === 0) {
    return { monthlyEmi: 0, totalPayment: 0, totalInterest: 0, principalRatioPct: 100 };
  }

  const monthlyEmi =
    r === 0
      ? P / n
      : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);

  const totalPayment = monthlyEmi * n;
  const totalInterest = Math.max(0, totalPayment - P);
  const principalRatioPct = totalPayment > 0 ? (P / totalPayment) * 100 : 100;

  return {
    monthlyEmi: Math.round(monthlyEmi),
    totalPayment: Math.round(totalPayment),
    totalInterest: Math.round(totalInterest),
    principalRatioPct: Number(principalRatioPct.toFixed(1)),
  };
}
