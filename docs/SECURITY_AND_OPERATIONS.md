# WealthTrack BD — Security Audit & Operations Guide

## 1. Security Controls Implemented

| Control | Implementation | Verification |
| :--- | :--- | :--- |
| **Authentication & Passwords** | Auth.js v5 (`next-auth@5`), `bcryptjs` (12 salt rounds), HTTP-only JWT cookies | `src/lib/auth/auth.ts`, `src/app/api/auth/register/route.ts` |
| **RBAC & Data Isolation** | Every private API endpoint calls `requireApiAuth()` or `requireApiRole()` and filters MongoDB queries by `new mongoose.Types.ObjectId(authResult.userId)` | All routes under `/api/accounts`, `/api/transactions`, `/api/budgets`, `/api/assets`, `/api/liabilities`, `/api/net-worth`, `/api/investments`, `/api/goals`, `/api/reports`, `/api/tax`, `/api/user/*` |
| **NoSQL Operator Sanitization** | `stripMongoOperators()` removes `$...` and dotted keys prior to `zod.safeParse()` | `src/lib/security/sanitize.ts` + Vitest suite |
| **Field-Level Encryption** | AES-256-GCM encryption for sensitive e-TIN data (`encryptedTin`, `select: false`) | `src/lib/security/encryption.ts` + Vitest suite |
| **Rate Limiting** | Sliding-window rate limiting on registration and password-reset endpoints | `src/lib/security/rate-limit.ts` + Vitest suite |
| **HTTP Security Headers** | `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`, `poweredByHeader: false` | `next.config.ts` & `vercel.json` |
| **Token Hygiene** | Email verification & password reset tokens stored as SHA-256 digests with MongoDB TTL expiration; generic forgot-password response prevents email enumeration | `src/models/AuthToken.ts` |

## 2. MongoDB Backup & Production Operations

1. **Automated Backups:** Enable MongoDB Atlas Continuous Cloud Backup (or daily M0/M2 snapshots) on your production cluster.
2. **Data Portability:** Authenticated users can download their profile archive via `GET /api/user/export`, and export full multi-sheet Excel/PDF financial packs from `/reports`.
3. **Key Rotation:** Rotate `AUTH_SECRET` and `ENCRYPTION_KEY` periodically via Vercel Environment Variables.
4. **DSE/CSE Market Feeds:** For institutional low-latency tick updates, set `DSE_FEED_MODE="licensed"` and `CSE_FEED_MODE="licensed"` alongside `MARKET_LICENSED_API_URL` and `MARKET_LICENSED_API_KEY`.
