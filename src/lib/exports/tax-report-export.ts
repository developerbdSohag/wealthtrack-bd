import { formatBDT } from "@/lib/formatters/bdt";
import type { BdTaxComputationResult } from "@/services/bd-tax-engine";

export async function exportBdTaxSummaryPdf(
  result: BdTaxComputationResult
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default;

  const doc = new jsPDF({ orientation: "portrait" });
  doc.setFontSize(15);
  doc.text(
    `WealthTrack BD — Bangladesh Income Tax Estimate (AY ${result.assessmentYear})`,
    14,
    16
  );

  doc.setFontSize(9);
  doc.text(
    `Rule Version: ${result.ruleVersion}  |  ${result.incomeYearLabel}`,
    14,
    23
  );
  doc.text(
    "ESTIMATE ONLY — Verify all figures and file officially at https://etaxnbr.gov.bd/",
    14,
    29
  );

  autoTable(doc, {
    startY: 35,
    head: [["Tax Computation Summary", "Amount (BDT)"]],
    body: [
      ["Gross Employment & Labour Compensation", formatBDT(result.grossSalaryTotal)],
      ["WPPF Exemption (Labour Act / 6th Sch.)", formatBDT(result.labourActExemptions.wppfExempt)],
      ["Salary Rule Exemption (1/3rd or Cap)", formatBDT(result.labourActExemptions.salaryRuleExemption)],
      ["Taxable Salary Income", formatBDT(result.taxableSalary)],
      ["Other Taxable Income", formatBDT(result.totalOtherIncome)],
      ["Total Taxable Income", formatBDT(result.totalTaxableIncome)],
      ["Tax-Free Threshold", formatBDT(result.taxFreeThreshold)],
      ["Gross Tax Before Rebate", formatBDT(result.grossTaxLiability)],
      ["Section 78 Allowable Investment Rebate", `- ${formatBDT(result.rebateAnalysis.allowableRebate)}`],
      [
        `Net Tax Liability${result.minimumTaxApplied ? " (Min Tax Applied)" : ""}`,
        formatBDT(result.netTaxAfterRebate),
      ],
      ["TDS / Advance Tax Paid", `- ${formatBDT(result.tdsAndAdvanceTax)}`],
      [
        result.netPayableOrRefund >= 0 ? "Estimated Net Tax Payable" : "Estimated Tax Refund",
        formatBDT(Math.abs(result.netPayableOrRefund)),
      ],
    ],
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [79, 70, 229] },
  });

  const afterMainY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 130;

  autoTable(doc, {
    startY: afterMainY + 7,
    head: [["Slab Breakdown", "Rate", "Taxable Slice", "Tax (BDT)"]],
    body: result.slabs.map((s) => [
      s.label,
      `${s.ratePct}%`,
      formatBDT(s.taxableSlice),
      formatBDT(s.taxAmount),
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  const afterSlabsY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY ?? 200;

  autoTable(doc, {
    startY: afterSlabsY + 7,
    head: [["IT-10B & IT-10BB Summary Statements", "Amount (BDT)"]],
    body: [
      ["Gross Assets (IT-10B)", formatBDT(result.statements.grossAssets)],
      ["Total Liabilities (IT-10B)", formatBDT(result.statements.totalLiabilities)],
      ["Net Wealth (IT-10B)", formatBDT(result.statements.netWealthIT10B)],
      ["Total Annual Expenditure (IT-10BB)", formatBDT(result.statements.totalExpenditureIT10BB)],
    ],
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [30, 41, 59] },
  });

  doc.save(`wealthtrack-bd-tax-AY-${result.assessmentYear}.pdf`);
}
