import { formatBDT } from "@/lib/formatters/bdt";
import type { ComprehensiveReportDto } from "@/services/reports-service";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function exportComprehensiveExcel(
  report: ComprehensiveReportDto
): Promise<void> {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "WealthTrack BD";
  workbook.created = new Date();

  // Sheet 1: Summary & Net Worth Statement
  const summarySheet = workbook.addWorksheet("Summary & Net Worth");
  summarySheet.columns = [
    { header: "Metric", key: "metric", width: 34 },
    { header: "Value (BDT / %)", key: "value", width: 22 },
  ];
  summarySheet.getRow(1).font = { bold: true };
  summarySheet.addRows([
    { metric: `Report Year`, value: report.year },
    { metric: `Total Income (${report.year})`, value: report.annualSummary.totalIncome },
    { metric: `Total Expenses (${report.year})`, value: report.annualSummary.totalExpense },
    { metric: `Net Cash Flow (${report.year})`, value: report.annualSummary.netCashflow },
    { metric: `Savings Rate (%)`, value: `${report.annualSummary.savingsRatePct}%` },
    { metric: `Liquid Cash, Bank & MFS`, value: report.netWorth.liquidAssets },
    { metric: `Physical & Fixed Assets`, value: report.netWorth.manualAssets },
    { metric: `Money Lent (Receivables)`, value: report.netWorth.receivablesLent },
    { metric: `Investment Portfolio`, value: report.netWorth.investmentAssets },
    { metric: `Total Assets`, value: report.netWorth.totalAssets },
    { metric: `Credit Card Liabilities`, value: report.netWorth.creditCardLiabilities },
    { metric: `Loans & Borrowing`, value: report.netWorth.loanLiabilities },
    { metric: `Total Liabilities`, value: report.netWorth.totalLiabilities },
    { metric: `Net Worth`, value: report.netWorth.netWorth },
    {
      metric: `Financial Health Score`,
      value: `${report.healthScore.score}/100 (${report.healthScore.grade})`,
    },
  ]);

  // Sheet 2: Monthly Cash Flow & YoY
  const cashflowSheet = workbook.addWorksheet("Monthly Cash Flow & YoY");
  cashflowSheet.columns = [
    { header: "Month", key: "label", width: 12 },
    { header: `${report.year} Income`, key: "income", width: 16 },
    { header: `${report.year} Expense`, key: "expense", width: 16 },
    { header: "Net Cash Flow", key: "netCashflow", width: 16 },
    { header: "Savings Rate (%)", key: "savingsRatePct", width: 16 },
    { header: `${report.previousYear} Income`, key: "prevYearIncome", width: 16 },
    { header: `${report.previousYear} Expense`, key: "prevYearExpense", width: 16 },
  ];
  cashflowSheet.getRow(1).font = { bold: true };
  cashflowSheet.addRows(report.monthlyRows);

  // Sheet 3: Investments
  const invSheet = workbook.addWorksheet("Investments");
  invSheet.columns = [
    { header: "Name", key: "name", width: 26 },
    { header: "Type", key: "assetType", width: 16 },
    { header: "Exchange/Symbol", key: "symbol", width: 18 },
    { header: "Cost Basis", key: "costBasis", width: 16 },
    { header: "Current Value", key: "currentValue", width: 16 },
    { header: "Unrealized P&L", key: "unrealizedPnl", width: 16 },
    { header: "Total Return %", key: "totalReturnPct", width: 15 },
    { header: "Price Source", key: "priceSource", width: 18 },
  ];
  invSheet.getRow(1).font = { bold: true };
  invSheet.addRows(
    report.investments.map((i) => ({
      name: i.name,
      assetType: i.assetType,
      symbol: i.exchange !== "NONE" && i.symbol ? `${i.exchange}:${i.symbol}` : "—",
      costBasis: i.costBasis,
      currentValue: i.currentValue,
      unrealizedPnl: i.unrealizedPnl,
      totalReturnPct: i.totalReturnPct,
      priceSource: i.priceSource,
    }))
  );

  // Sheet 4: Liabilities
  const liabSheet = workbook.addWorksheet("Liabilities");
  liabSheet.columns = [
    { header: "Title", key: "title", width: 24 },
    { header: "Type", key: "type", width: 18 },
    { header: "Counterparty", key: "counterparty", width: 22 },
    { header: "Principal", key: "principalAmount", width: 16 },
    { header: "Outstanding", key: "outstandingAmount", width: 16 },
    { header: "EMI", key: "emiAmount", width: 14 },
    { header: "Status", key: "status", width: 12 },
  ];
  liabSheet.getRow(1).font = { bold: true };
  liabSheet.addRows(report.liabilities);

  // Sheet 5: Budget Performance
  const budgetSheet = workbook.addWorksheet("Budget Performance");
  budgetSheet.columns = [
    { header: "Category", key: "category", width: 22 },
    { header: "Planned", key: "planned", width: 16 },
    { header: "Actual", key: "actual", width: 16 },
    { header: "Variance", key: "variance", width: 16 },
    { header: "Utilization (%)", key: "utilizationPct", width: 16 },
  ];
  budgetSheet.getRow(1).font = { bold: true };
  budgetSheet.addRows(report.budgetPerformance);

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, `wealthtrack-bd-report-${report.year}.xlsx`);
}

export async function exportComprehensivePdf(
  report: ComprehensiveReportDto
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default;

  const doc = new jsPDF({ orientation: "portrait" });
  doc.setFontSize(16);
  doc.text(`WealthTrack BD — Financial Report (${report.year})`, 14, 16);

  doc.setFontSize(10);
  doc.text(
    `Net Worth: ${formatBDT(report.netWorth.netWorth)}  |  Health Score: ${
      report.healthScore.score
    }/100 (${report.healthScore.grade})`,
    14,
    24
  );

  autoTable(doc, {
    startY: 30,
    head: [["Balance Sheet & Annual Summary", "Amount (BDT / %)"]],
    body: [
      [`Total Income (${report.year})`, formatBDT(report.annualSummary.totalIncome)],
      [`Total Expenses (${report.year})`, formatBDT(report.annualSummary.totalExpense)],
      ["Net Cash Flow", formatBDT(report.annualSummary.netCashflow)],
      ["Annual Savings Rate", `${report.annualSummary.savingsRatePct}%`],
      ["Total Assets", formatBDT(report.netWorth.totalAssets)],
      ["Total Liabilities", formatBDT(report.netWorth.totalLiabilities)],
      ["Net Worth", formatBDT(report.netWorth.netWorth)],
    ],
    styles: { fontSize: 9 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  const afterSummaryY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 100;

  autoTable(doc, {
    startY: afterSummaryY + 8,
    head: [
      [
        "Month",
        `${report.year} Income`,
        `${report.year} Expense`,
        "Net",
        "Savings %",
        `${report.previousYear} Net`,
      ],
    ],
    body: report.monthlyRows.map((r) => [
      r.label,
      formatBDT(r.income),
      formatBDT(r.expense),
      formatBDT(r.netCashflow),
      `${r.savingsRatePct}%`,
      formatBDT(r.prevYearIncome - r.prevYearExpense),
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  doc.save(`wealthtrack-bd-report-${report.year}.pdf`);
}
