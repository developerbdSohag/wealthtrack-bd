import type { IInvestment, InvestmentAssetType } from "@/models/Investment";
import type { ExchangeCode, MarketPriceSource } from "@/types/finance";

export interface InvestmentDto {
  id: string;
  assetType: InvestmentAssetType;
  name: string;
  symbol: string;
  exchange: ExchangeCode | "NONE";
  institution: string;
  initialInvestment: number;
  monthlyContribution: number;
  purchaseDate: string;
  maturityDate: string | null;
  interestRatePct: number | null;
  units: number;
  avgBuyPrice: number;
  currentUnitPrice: number;
  costBasis: number;
  currentValue: number;
  unrealizedPnl: number;
  realizedPnl: number;
  dividendIncome: number;
  totalReturnAmount: number;
  totalReturnPct: number;
  annualizedReturnPct: number;
  priceSource: MarketPriceSource;
  lastPriceUpdatedAt: string | null;
  notes: string;
}

export interface PortfolioSummary {
  totalCostBasis: number;
  totalCurrentValue: number;
  totalUnrealizedPnl: number;
  totalRealizedPnl: number;
  totalDividendIncome: number;
  totalReturnPct: number;
  holdingsCount: number;
  allocationByType: Array<{ name: string; value: number; percentage: number }>;
}

const ASSET_TYPE_LABELS: Record<InvestmentAssetType, string> = {
  dps: "Bank DPS",
  fdr: "Bank FDR",
  sanchayapatra: "Sanchayapatra",
  mutual_fund: "Mutual Funds",
  sip: "SIP",
  stock: "DSE / CSE Stocks",
  bond: "Bonds",
  gold: "Gold",
  other: "Other",
};

export function serializeInvestment(doc: IInvestment): InvestmentDto {
  const unitCost =
    doc.units > 0 && doc.avgBuyPrice > 0 ? doc.units * doc.avgBuyPrice : 0;
  const costBasis = Math.round(
    unitCost > 0 ? unitCost : doc.initialInvestment
  );

  const computedMarketVal =
    doc.units > 0 && doc.currentUnitPrice > 0
      ? doc.units * doc.currentUnitPrice
      : doc.currentValue;
  const currentValue = Math.round(computedMarketVal);

  const unrealizedPnl = currentValue - costBasis;
  const totalReturnAmount =
    unrealizedPnl + doc.realizedPnl + doc.dividendIncome;

  const totalReturnPct =
    costBasis > 0
      ? Number(((totalReturnAmount / costBasis) * 100).toFixed(2))
      : 0;

  const daysHeld = Math.max(
    1,
    (Date.now() - doc.purchaseDate.getTime()) / (24 * 60 * 60 * 1000)
  );
  const yearsHeld = daysHeld / 365.25;
  let annualizedReturnPct = totalReturnPct;
  if (costBasis > 0 && yearsHeld >= 0.1) {
    const endingRatio = Math.max(0.01, (costBasis + totalReturnAmount) / costBasis);
    const cagr = (Math.pow(endingRatio, 1 / yearsHeld) - 1) * 100;
    annualizedReturnPct = Number.isFinite(cagr)
      ? Number(cagr.toFixed(2))
      : totalReturnPct;
  }

  return {
    id: doc._id.toString(),
    assetType: doc.assetType,
    name: doc.name,
    symbol: doc.symbol ?? "",
    exchange: doc.exchange,
    institution: doc.institution ?? "",
    initialInvestment: Math.round(doc.initialInvestment),
    monthlyContribution: Math.round(doc.monthlyContribution),
    purchaseDate: doc.purchaseDate.toISOString(),
    maturityDate: doc.maturityDate ? doc.maturityDate.toISOString() : null,
    interestRatePct:
      typeof doc.interestRatePct === "number" ? doc.interestRatePct : null,
    units: doc.units,
    avgBuyPrice: doc.avgBuyPrice,
    currentUnitPrice: doc.currentUnitPrice,
    costBasis,
    currentValue,
    unrealizedPnl,
    realizedPnl: Math.round(doc.realizedPnl),
    dividendIncome: Math.round(doc.dividendIncome),
    totalReturnAmount: Math.round(totalReturnAmount),
    totalReturnPct,
    annualizedReturnPct,
    priceSource: doc.priceSource,
    lastPriceUpdatedAt: doc.lastPriceUpdatedAt
      ? doc.lastPriceUpdatedAt.toISOString()
      : null,
    notes: doc.notes ?? "",
  };
}

export function computePortfolioSummary(
  items: InvestmentDto[]
): PortfolioSummary {
  let totalCostBasis = 0;
  let totalCurrentValue = 0;
  let totalUnrealizedPnl = 0;
  let totalRealizedPnl = 0;
  let totalDividendIncome = 0;

  const typeMap = new Map<InvestmentAssetType, number>();

  for (const item of items) {
    totalCostBasis += item.costBasis;
    totalCurrentValue += item.currentValue;
    totalUnrealizedPnl += item.unrealizedPnl;
    totalRealizedPnl += item.realizedPnl;
    totalDividendIncome += item.dividendIncome;
    typeMap.set(
      item.assetType,
      (typeMap.get(item.assetType) ?? 0) + item.currentValue
    );
  }

  const totalReturnAmount =
    totalUnrealizedPnl + totalRealizedPnl + totalDividendIncome;
  const totalReturnPct =
    totalCostBasis > 0
      ? Number(((totalReturnAmount / totalCostBasis) * 100).toFixed(2))
      : 0;

  const allocationByType = Array.from(typeMap.entries())
    .filter(([, val]) => val > 0)
    .sort(([, a], [, b]) => b - a)
    .map(([type, val]) => ({
      name: ASSET_TYPE_LABELS[type],
      value: Math.round(val),
      percentage:
        totalCurrentValue > 0
          ? Number(((val / totalCurrentValue) * 100).toFixed(1))
          : 0,
    }));

  return {
    totalCostBasis: Math.round(totalCostBasis),
    totalCurrentValue: Math.round(totalCurrentValue),
    totalUnrealizedPnl: Math.round(totalUnrealizedPnl),
    totalRealizedPnl: Math.round(totalRealizedPnl),
    totalDividendIncome: Math.round(totalDividendIncome),
    totalReturnPct,
    holdingsCount: items.length,
    allocationByType,
  };
}
