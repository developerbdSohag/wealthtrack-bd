export const INCOME_CATEGORIES = [
  "Salary",
  "Business Income",
  "Freelance Income",
  "Rental Income",
  "Investment Income",
  "Other Income",
] as const;

export const EXPENSE_CATEGORIES = [
  "Household",
  "Groceries",
  "Transportation",
  "Medical",
  "Education",
  "Utilities",
  "Entertainment",
  "Shopping",
  "Family",
  "Personal Expenses",
  "Other Expenses",
] as const;

export const ACCOUNT_TYPES = [
  { id: "cash", label: "Cash", labelBn: "নগদ টাকা" },
  { id: "bank", label: "Bank Account", labelBn: "ব্যাংক অ্যাকাউন্ট" },
  { id: "bkash", label: "bKash", labelBn: "বিকাশ" },
  { id: "nagad", label: "Nagad", labelBn: "নগদ" },
  { id: "rocket", label: "Rocket", labelBn: "রকেট" },
  { id: "mfs", label: "Other MFS", labelBn: "অন্যান্য এমএফএস" },
  { id: "credit_card", label: "Credit Card", labelBn: "ক্রেডিট কার্ড" },
] as const;

export const INVESTMENT_ASSET_TYPES = [
  { id: "dps", label: "Bank DPS" },
  { id: "fdr", label: "Bank FDR" },
  { id: "sanchayapatra", label: "Sanchayapatra" },
  { id: "mutual_fund", label: "Mutual Fund" },
  { id: "sip", label: "SIP" },
  { id: "stock", label: "DSE / CSE Stock" },
  { id: "bond", label: "Bond" },
  { id: "gold", label: "Gold" },
  { id: "real_estate", label: "Real Estate" },
  { id: "other", label: "Other Assets" },
] as const;
