import { formatBDT } from "@/lib/formatters/bdt";
import type {
  TransactionDto,
  TransactionsAnalytics,
} from "@/services/transaction-service";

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

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function exportTransactionsCsv(transactions: TransactionDto[]): void {
  const headers = [
    "Date",
    "Type",
    "Category",
    "Subcategory",
    "Account",
    "To Account",
    "Description",
    "Amount (BDT)",
  ];

  const rows = transactions.map((tx) => [
    tx.date.slice(0, 10),
    tx.type.toUpperCase(),
    tx.category,
    tx.subcategory,
    tx.accountName,
    tx.toAccountName ?? "",
    tx.description,
    String(tx.amount),
  ]);

  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  triggerDownload(blob, "wealthtrack-bd-transactions.csv");
}

export async function exportTransactionsExcel(
  transactions: TransactionDto[]
): Promise<void> {
  const ExcelJS = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "WealthTrack BD";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Transactions");
  sheet.columns = [
    { header: "Date", key: "date", width: 14 },
    { header: "Type", key: "type", width: 12 },
    { header: "Category", key: "category", width: 22 },
    { header: "Subcategory", key: "subcategory", width: 18 },
    { header: "Account", key: "account", width: 22 },
    { header: "To Account", key: "toAccount", width: 22 },
    { header: "Description", key: "description", width: 32 },
    { header: "Amount (BDT)", key: "amount", width: 16 },
  ];

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };

  for (const tx of transactions) {
    sheet.addRow({
      date: tx.date.slice(0, 10),
      type: tx.type.toUpperCase(),
      category: tx.category,
      subcategory: tx.subcategory,
      account: tx.accountName,
      toAccount: tx.toAccountName ?? "",
      description: tx.description,
      amount: tx.amount,
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerDownload(blob, "wealthtrack-bd-transactions.xlsx");
}

export async function exportTransactionsPdf(
  transactions: TransactionDto[],
  analytics: TransactionsAnalytics
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTableModule = await import("jspdf-autotable");
  const autoTable = autoTableModule.default;

  const doc = new jsPDF({ orientation: "landscape" });
  doc.setFontSize(16);
  doc.text("WealthTrack BD — Transaction Ledger Statement", 14, 16);

  doc.setFontSize(10);
  doc.text(
    `Income: ${formatBDT(analytics.totalIncome)}   |   Expenses: ${formatBDT(
      analytics.totalExpense
    )}   |   Net Cashflow: ${formatBDT(
      analytics.netCashflow
    )}   |   Transfers (Excluded): ${formatBDT(analytics.transferVolume)}`,
    14,
    24
  );

  autoTable(doc, {
    startY: 30,
    head: [
      [
        "Date",
        "Type",
        "Category",
        "Account",
        "To Account",
        "Description",
        "Amount (BDT)",
      ],
    ],
    body: transactions.map((tx) => [
      tx.date.slice(0, 10),
      tx.type.toUpperCase(),
      tx.category,
      tx.accountName,
      tx.toAccountName ?? "—",
      tx.description || "—",
      formatBDT(tx.amount),
    ]),
    styles: { fontSize: 8.5 },
    headStyles: { fillColor: [16, 185, 129] },
  });

  doc.save("wealthtrack-bd-transactions.pdf");
}
