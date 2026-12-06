import type { SupportedLanguage } from "@/types/finance";

export interface Dictionary {
  brand: string;
  tagline: string;
  nav: {
    features: string;
    calculators: string;
    roadmap: string;
    dashboard: string;
    signIn: string;
    getStarted: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleAccent: string;
    subtitle: string;
    ctaPrimary: string;
    ctaSecondary: string;
    highlights: {
      accounts: string;
      market: string;
      tax: string;
    };
  };
  calculators: {
    heading: string;
    subheading: string;
    disclaimer: string;
    tabs: {
      wealth: string;
      tax: string;
      emi: string;
    };
  };
  shell: {
    overview: string;
    transactions: string;
    accounts: string;
    budgets: string;
    investments: string;
    market: string;
    goals: string;
    liabilities: string;
    reports: string;
    tax: string;
    settings: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    continueGoogle: string;
    emailLabel: string;
    passwordLabel: string;
    nameLabel: string;
    forgotPassword: string;
    noAccount: string;
    hasAccount: string;
    phase3Notice: string;
  };
}

export const DICTIONARY: Record<SupportedLanguage, Dictionary> = {
  en: {
    brand: "WealthTrack BD",
    tagline: "Personal Finance, DSE/CSE Portfolio & NBR Tax Operating System",
    nav: {
      features: "Features",
      calculators: "Calculators",
      roadmap: "Roadmap",
      dashboard: "App Shell",
      signIn: "Sign In",
      getStarted: "Create Account",
    },
    hero: {
      badge: "Built for Bangladesh · English & বাংলা · BDT (৳) Native",
      titleLine1: "Master your daily cash flow,",
      titleAccent: "grow toward ৳1 Crore.",
      subtitle:
        "Track Cash, Bank, bKash, Nagad & Rocket in one unified ledger. Monitor DPS, FDR, Sanchayapatra, DSE/CSE investments, and estimate NBR income tax with versioned Assessment Year rules.",
      ctaPrimary: "Explore Dashboard Shell",
      ctaSecondary: "Try Live Calculators",
      highlights: {
        accounts: "bKash, Nagad, Rocket & Bank Ledger",
        market: "DSE & CSE Portfolio Adapter",
        tax: "Versioned NBR & Labour Tax Estimator",
      },
    },
    calculators: {
      heading: "Free Interactive Financial Calculators",
      subheading:
        "Model your ৳1 Crore wealth path, estimate Bangladesh AY 2026–27 income tax, or calculate reducing-balance loan EMIs — zero login required.",
      disclaimer:
        "All calculator outputs are simulated estimates for financial planning. Verify official tax filings at etaxnbr.gov.bd.",
      tabs: {
        wealth: "৳1 Crore Wealth Planner",
        tax: "BD Income Tax (AY 2026–27)",
        emi: "Loan EMI & DPS",
      },
    },
    shell: {
      overview: "Overview",
      transactions: "Income & Expense",
      accounts: "Accounts & MFS",
      budgets: "Budgets",
      investments: "Investments",
      market: "DSE & CSE Market",
      goals: "Wealth Goals",
      liabilities: "Loans & Liabilities",
      reports: "Reports & Export",
      tax: "BD Income Tax",
      settings: "Settings",
    },
    auth: {
      loginTitle: "Welcome back to WealthTrack BD",
      loginSubtitle: "Sign in to access your encrypted personal finance workspace.",
      registerTitle: "Create your WealthTrack BD account",
      registerSubtitle: "Start tracking BDT accounts, budgets, DSE/CSE stocks, and tax plans.",
      continueGoogle: "Continue with Google",
      emailLabel: "Email address",
      passwordLabel: "Password",
      nameLabel: "Full name",
      forgotPassword: "Forgot password?",
      noAccount: "New to WealthTrack BD?",
      hasAccount: "Already have an account?",
      phase3Notice:
        "Auth UI & Zod validation are active. Live MongoDB session & Google OAuth connect in Phase 3.",
    },
  },
  bn: {
    brand: "WealthTrack BD",
    tagline: "পার্সোনাল ফাইন্যান্স, DSE/CSE পোর্টফোলিও ও আয়কর প্ল্যাটফর্ম",
    nav: {
      features: "ফিচারসমূহ",
      calculators: "ক্যালকুলেটর",
      roadmap: "রোডম্যাপ",
      dashboard: "অ্যাপ শেল",
      signIn: "লগইন",
      getStarted: "অ্যাকাউন্ট খুলুন",
    },
    hero: {
      badge: "বাংলাদেশের জন্য নির্মিত · English ও বাংলা · টাকা (৳)",
      titleLine1: "দৈনন্দিন আয়-ব্যয় নিয়ন্ত্রণ করুন,",
      titleAccent: "গড়ুন ৳১ কোটির সম্পদ।",
      subtitle:
        "নগদ টাকা, ব্যাংক, বিকাশ, নগদ ও রকেট একসাথে হিসাব রাখুন। DPS, FDR, সঞ্চয়পত্র, DSE/CSE শেয়ার এবং বর্তমান NBR ও শ্রম আইন অনুযায়ী আয়কর হিসাব করুন।",
      ctaPrimary: "ড্যাশবোর্ড শেল দেখুন",
      ctaSecondary: "ক্যালকুলেটর ব্যবহার করুন",
      highlights: {
        accounts: "বিকাশ, নগদ, রকেট ও ব্যাংক লেজার",
        market: "DSE ও CSE মার্কেট ডেটা অ্যাডাপ্টার",
        tax: "ভার্সনভিত্তিক NBR আয়কর হিসাব",
      },
    },
    calculators: {
      heading: "ফ্রি ইন্টারেক্টিভ ফাইন্যান্সিয়াল ক্যালকুলেটর",
      subheading:
        "লগইন ছাড়াই আপনার ৳১ কোটি লক্ষ্য, বাংলাদেশ আয়কর (AY 2026–27) এবং ঋণের EMI হিসাব করে দেখুন।",
      disclaimer:
        "সকল হিসাব শুধুমাত্র আনুমানিক পরিকল্পনা নির্দেশিকা। চূড়ান্ত রিটার্নের জন্য etaxnbr.gov.bd যাচাই করুন।",
      tabs: {
        wealth: "৳১ কোটি ওয়েলথ প্ল্যানার",
        tax: "বাংলাদেশ আয়কর (AY 2026–27)",
        emi: "লোন EMI ও DPS",
      },
    },
    shell: {
      overview: "ড্যাশবোর্ড",
      transactions: "আয় ও ব্যয়",
      accounts: "অ্যাকাউন্ট ও MFS",
      budgets: "বাজেট",
      investments: "বিনিয়োগ",
      market: "DSE ও CSE মার্কেট",
      goals: "আর্থিক লক্ষ্য",
      liabilities: "ঋণ ও দায়",
      reports: "রিপোর্ট ও এক্সপোর্ট",
      tax: "আয়কর ক্যালকুলেটর",
      settings: "সেটিংস",
    },
    auth: {
      loginTitle: "WealthTrack BD-তে স্বাগতম",
      loginSubtitle: "আপনার নিরাপদ পার্সোনাল ফাইন্যান্স ড্যাশবোর্ডে প্রবেশ করুন।",
      registerTitle: "নতুন অ্যাকাউন্ট তৈরি করুন",
      registerSubtitle: "আয়-ব্যয়, বাজেট, DSE/CSE বিনিয়োগ ও আয়কর পরিচালনা শুরু করুন।",
      continueGoogle: "Google দিয়ে চালিয়ে যান",
      emailLabel: "ইমেইল ঠিকানা",
      passwordLabel: "পাসওয়ার্ড",
      nameLabel: "পূর্ণ নাম",
      forgotPassword: "পাসওয়ার্ড ভুলে গেছেন?",
      noAccount: "নতুন ব্যবহারকারী?",
      hasAccount: "ইতিমধ্যেই অ্যাকাউন্ট আছে?",
      phase3Notice:
        "ফর্ম ও Zod ভ্যালিডেশন প্রস্তুত। Phase 3-তে MongoDB সেশন ও Google OAuth যুক্ত হবে।",
    },
  },
};
