# WealthTrack BD — Software Requirements Specification (SRS) & Architecture Blueprint

> **Product:** WealthTrack BD — Personal Finance, Budgeting, Market Intelligence & Wealth Management Platform  
> **Target Market:** Bangladesh (BDT `৳`, Bangla/English i18n, Local MFS & Banking, DSE/CSE Equities, NBR Income Tax) with multi-currency global expansion support.  
> **Project Root:** `C:\my_project`

---

## 1. Executive Vision & Differentiation

Inspired by the Bangladesh-first practicality of Sholoo Ana (`sholooana.com`), **WealthTrack BD** is an original, institutional-grade personal finance operating system combining:
1. **Daily Cash-Flow & Multi-Account Ledger** (Cash, Bank, Credit Card, bKash, Nagad, Rocket, Upay — with zero-double-count internal transfers).
2. **Budgets & Recurring Obligations** (Monthly/Yearly category limits, alerts, EMI & bill reminders).
3. **Local Savings & Capital Market Portfolio** (DPS, FDR, Sanchayapatra, SIP, Mutual Funds, Gold, Real Estate, and **DSE / CSE Stocks** with a transparent data-provenance model).
4. **Dynamic Wealth Planner & ৳1 Crore Tracker** (Conservative / Moderate / Optimistic projections, inflation adjustment, goal probability).
5. **Versioned Bangladesh Income Tax & Labour-Benefit Engine** (Assessment-Year-versioned NBR slabs, Labour Act provident/gratuity/WPPF exemptions, Section 78 investment rebate, Asset/Liability & Expenditure statements, aligned with `bdtaxation.com` references).

---

## 2. System Architecture & Key Decisions

1. **DSE (`dse.com.bd`) & CSE (`cse.com.bd`) Market Data Adapter:**
   - Pluggable provider pattern (`OFFICIAL_FEED`, `EXCHANGE_SNAPSHOT` cached polling during Sun–Thu 10:00–14:30 BST trading hours + SSE stream to clients, and `MANUAL` user entry).
   - Every quote tracks `exchange`, `source`, `fetchedAt`, and `marketStatus` — never fabricating live market prices.
2. **Versioned Bangladesh Income Tax Rules (`TaxRuleConfig`):**
   - Stored as versioned rules keyed by `assessmentYear` (e.g., `2026-2027`), never hardcoded without version metadata.
   - All outputs clearly labeled as estimates requiring verification against NBR `etaxnbr.gov.bd`.
3. **Database & Security:**
   - MongoDB + Mongoose with serverless connection caching (`src/lib/db/mongoose.ts`).
   - Auth.js v5 (Google OAuth + Credentials), Zod validation, server-side ownership scoping (`userId`), AES-256-GCM encryption for sensitive tax/TIN fields, and rate limiting.

---

## 3. 12-Phase Development Roadmap

1. **Phase 1:** Project architecture and environment setup *(Completed)*
2. **Phase 2:** UI/UX design system and landing page
3. **Phase 3:** Authentication and user management
4. **Phase 4:** Database design and account management
5. **Phase 5:** Income and expense tracking
6. **Phase 6:** Budget and financial planning
7. **Phase 7:** Assets, liabilities, and net worth
8. **Phase 8:** Investment portfolio & DSE/CSE market integration
9. **Phase 9:** Wealth projection and financial goals (৳1 Crore tracker)
10. **Phase 10:** Reports and analytics (PDF & Excel exports)
11. **Phase 11:** Bangladesh income tax module
12. **Phase 12:** Testing, security audit, GitHub push, and Vercel deployment
