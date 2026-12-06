# WealthTrack BD

**Personal Finance, Budgeting, DSE/CSE Portfolio & Bangladesh Income Tax Platform**

WealthTrack BD is a full-stack Next.js (App Router) + TypeScript + MongoDB personal finance platform built for individuals and families in Bangladesh, supporting English & বাংলা (`en`/`bn`), BDT (`৳` Lakh/Crore) formatting, bKash/Nagad/Rocket/Bank accounts, DPS/FDR/Sanchayapatra, DSE/CSE stock tracking, a ৳1 Crore wealth planner, and Assessment-Year-versioned NBR & Labour Act income tax estimation.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Shadcn/UI (Radix + CVA), Framer Motion, Recharts, TanStack Table, Zustand, Lucide Icons
- **Backend & DB:** Next.js Route Handlers, MongoDB + Mongoose, Auth.js v5 (Credentials + Google OAuth), Zod, `bcryptjs`, AES-256-GCM encryption
- **Exports & Testing:** ExcelJS (`.xlsx`), jsPDF + autoTable (`.pdf`), Vitest

## Local Development Setup

```powershell
cd C:\my_project
Copy-Item .env.example .env.local
# Add MONGODB_URI, AUTH_SECRET, ENCRYPTION_KEY (and optional GOOGLE_CLIENT_ID/SECRET)
npm install
npm run dev
```

## Verification Commands

```powershell
npm test        # Run Vitest unit test suite
npm run typecheck
npm run lint
npm run build
```

## Documentation
- [Software Requirements Specification & Architecture](docs/SRS_AND_ARCHITECTURE.md)
- [Security Audit & Operations Guide](docs/SECURITY_AND_OPERATIONS.md)
