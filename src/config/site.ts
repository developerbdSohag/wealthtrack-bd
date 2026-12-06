export const SITE_CONFIG = {
  name: "WealthTrack BD",
  tagline: "Personal Finance, Budgeting, DSE/CSE Portfolio & NBR Tax Platform",
  description:
    "All-in-one Bangladesh personal finance operating system: track daily income & expenses, bKash/Nagad/bank accounts, DPS/FDR/Sanchayapatra, DSE & CSE stocks, ৳1 Crore wealth goals, and versioned NBR income tax.",
  defaultCurrency: "BDT" as const,
  supportedLanguages: ["en", "bn"] as const,
  exchanges: {
    DSE: {
      name: "Dhaka Stock Exchange",
      url: "https://www.dse.com.bd/",
      tradingDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
      openTimeBst: "10:00",
      closeTimeBst: "14:30",
    },
    CSE: {
      name: "Chittagong Stock Exchange",
      url: "https://www.cse.com.bd/",
      tradingDays: ["Sun", "Mon", "Tue", "Wed", "Thu"],
      openTimeBst: "10:00",
      closeTimeBst: "14:30",
    },
  },
  taxReference: {
    officialPortal: "https://etaxnbr.gov.bd/",
    referenceGuide: "https://bdtaxation.com/",
  },
} as const;

export const APP_NAV_ITEMS = [
  { key: "overview", href: "/dashboard", icon: "LayoutDashboard", phase: 2 },
  { key: "transactions", href: "/dashboard?module=transactions", icon: "ArrowLeftRight", phase: 5 },
  { key: "accounts", href: "/dashboard?module=accounts", icon: "Wallet", phase: 4 },
  { key: "budgets", href: "/dashboard?module=budgets", icon: "PieChart", phase: 6 },
  { key: "investments", href: "/dashboard?module=investments", icon: "TrendingUp", phase: 8 },
  { key: "market", href: "/dashboard?module=market", icon: "Activity", phase: 8 },
  { key: "goals", href: "/dashboard?module=goals", icon: "Target", phase: 9 },
  { key: "liabilities", href: "/dashboard?module=liabilities", icon: "CreditCard", phase: 7 },
  { key: "reports", href: "/dashboard?module=reports", icon: "FileSpreadsheet", phase: 10 },
  { key: "tax", href: "/dashboard?module=tax", icon: "Calculator", phase: 11 },
  { key: "settings", href: "/dashboard?module=settings", icon: "Settings", phase: 3 },
] as const;

export const DEVELOPMENT_PHASES = [
  { phase: 1, title: "Architecture & Environment Setup", status: "completed" },
  { phase: 2, title: "UI/UX Design System & Landing Page", status: "completed" },
  { phase: 3, title: "Authentication & User Management", status: "upcoming" },
  { phase: 4, title: "Database Design & Account Management", status: "upcoming" },
  { phase: 5, title: "Income & Expense Management", status: "upcoming" },
  { phase: 6, title: "Budget & Financial Planning", status: "upcoming" },
  { phase: 7, title: "Assets, Liabilities & Net Worth", status: "upcoming" },
  { phase: 8, title: "Investments & DSE/CSE Live Feed", status: "upcoming" },
  { phase: 9, title: "Financial Goals & ৳1 Crore Planner", status: "upcoming" },
  { phase: 10, title: "Reports, PDF & Excel Analytics", status: "upcoming" },
  { phase: 11, title: "Bangladesh Income Tax Module", status: "upcoming" },
  { phase: 12, title: "Testing, Security Audit & Deployment", status: "upcoming" },
] as const;
