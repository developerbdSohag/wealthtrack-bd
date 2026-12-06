"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  CreditCard,
  FileSpreadsheet,
  Landmark,
  Layers,
  PiggyBank,
  ShieldCheck,
  Sparkles,
  Target,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { InteractiveCalculators } from "@/components/marketing/interactive-calculators";
import { DEVELOPMENT_PHASES, SITE_CONFIG } from "@/config/site";
import { useDictionary } from "@/lib/i18n/use-dictionary";

const FEATURES = [
  {
    icon: Wallet,
    title: "Multi-Account & MFS Ledger",
    description:
      "Unify Cash, Bank Accounts, Credit Cards, bKash, Nagad, and Rocket with zero-double-count internal transfers.",
    accent: "text-emerald-600 dark:text-emerald-400",
  },
  {
    icon: PiggyBank,
    title: "DPS, FDR & Sanchayapatra",
    description:
      "Track installment maturity, profit payouts, SIPs, mutual funds, gold, and real estate in one asset ledger.",
    accent: "text-indigo-600 dark:text-indigo-400",
  },
  {
    icon: Activity,
    title: "DSE & CSE Stock Adapter",
    description:
      "Monitor Dhaka & Chittagong Stock Exchange holdings with live-session SSE streaming and strict source provenance.",
    accent: "text-sky-600 dark:text-sky-400",
  },
  {
    icon: Target,
    title: "৳1 Crore Wealth Planner",
    description:
      "Simulate monthly SIP step-ups, inflation-adjusted future values, and Conservative/Moderate/Optimistic paths.",
    accent: "text-amber-600 dark:text-amber-400",
  },
  {
    icon: Landmark,
    title: "Bangladesh Income Tax Engine",
    description:
      "Versioned AY slabs, Labour Act benefits (PF/Gratuity/WPPF), Section 78 rebate, and Assets/Expenditure statements.",
    accent: "text-violet-600 dark:text-violet-400",
  },
  {
    icon: FileSpreadsheet,
    title: "PDF, CSV & Excel Reports",
    description:
      "Generate monthly cash flow, net worth statements, budget performance, and YoY analytics ready for export.",
    accent: "text-rose-600 dark:text-rose-400",
  },
] as const;

export function LandingPage() {
  const { t } = useDictionary();

  return (
    <div className="flex min-h-screen flex-col">
      {/* Sticky Glass Navbar */}
      <header className="glass-surface sticky top-0 z-40 border-b border-slate-200/80 dark:border-zinc-800/80">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5 font-bold tracking-tight">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <Layers className="h-5 w-5" />
            </span>
            <span className="text-base sm:text-lg">{t.brand}</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-zinc-300">
            <a href="#features" className="hover:text-slate-950 dark:hover:text-white">
              {t.nav.features}
            </a>
            <a href="#calculators" className="hover:text-slate-950 dark:hover:text-white">
              {t.nav.calculators}
            </a>
            <a href="#roadmap" className="hover:text-slate-950 dark:hover:text-white">
              {t.nav.roadmap}
            </a>
            <Link href="/dashboard" className="hover:text-slate-950 dark:hover:text-white">
              {t.nav.dashboard}
            </Link>
          </nav>

          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">{t.nav.signIn}</Link>
            </Button>
            <Button asChild variant="emerald" size="sm">
              <Link href="/register">{t.nav.getStarted}</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-12 sm:px-6 sm:py-16">
        {/* Hero */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white p-8 shadow-sm sm:p-12 dark:border-zinc-800/90 dark:bg-zinc-900/90"
        >
          <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />

          <div className="relative z-10 max-w-3xl space-y-6">
            <Badge variant="emerald" className="px-3 py-1">
              <Sparkles className="h-3.5 w-3.5" />
              {t.hero.badge}
            </Badge>

            <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.12]">
              {t.hero.titleLine1}{" "}
              <span className="bg-gradient-to-r from-emerald-600 to-indigo-600 bg-clip-text text-transparent dark:from-emerald-400 dark:to-indigo-400">
                {t.hero.titleAccent}
              </span>
            </h1>

            <p className="text-base leading-relaxed text-slate-600 sm:text-lg dark:text-zinc-300">
              {t.hero.subtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild variant="emerald" size="lg">
                <Link href="/dashboard">
                  {t.hero.ctaPrimary}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <a href="#calculators">{t.hero.ctaSecondary}</a>
              </Button>
            </div>

            <div className="grid gap-3 pt-4 sm:grid-cols-3">
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-950/60">
                <CreditCard className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{t.hero.highlights.accounts}</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-950/60">
                <BarChart3 className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>{t.hero.highlights.market}</span>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium dark:border-zinc-800 dark:bg-zinc-950/60">
                <ShieldCheck className="h-4 w-4 shrink-0 text-amber-600" />
                <span>{t.hero.highlights.tax}</span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Interactive Calculator Suite */}
        <InteractiveCalculators />

        {/* Feature Bento Grid */}
        <section id="features" className="scroll-mt-20 space-y-6">
          <div>
            <Badge variant="indigo" className="mb-2">
              Platform Modules
            </Badge>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Everything required to manage personal wealth in Bangladesh
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                >
                  <Card className="h-full hover:border-emerald-300 dark:hover:border-emerald-800">
                    <CardHeader>
                      <Icon className={`mb-2 h-6 w-6 ${feat.accent}`} />
                      <CardTitle>{feat.title}</CardTitle>
                      <CardDescription>{feat.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* DSE/CSE & Tax Transparency Banner */}
        <section className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                DSE &amp; CSE Market Intelligence
              </Badge>
              <CardTitle className="pt-1">Honest Market Data Provenance</CardTitle>
              <CardDescription>
                Supports official MDS feeds, cached trading-hour snapshots (Sun–Thu, 10:00–14:30 BST) streamed via SSE, and manual quotes — never fabricated stock prices.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3 text-xs">
              <a
                href={SITE_CONFIG.exchanges.DSE.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Dhaka Stock Exchange (dse.com.bd) →
              </a>
              <a
                href={SITE_CONFIG.exchanges.CSE.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Chittagong Stock Exchange (cse.com.bd) →
              </a>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Badge variant="outline" className="w-fit">
                NBR &amp; Labour Act Compliance
              </Badge>
              <CardTitle className="pt-1">Versioned Assessment-Year Tax Rules</CardTitle>
              <CardDescription>
                Every tax slab, threshold, and Section 78 rebate rule is stored per Assessment Year so past returns never break when Finance Acts change.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3 text-xs">
              <a
                href={SITE_CONFIG.taxReference.officialPortal}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
              >
                Official NBR e-Return (etaxnbr.gov.bd) →
              </a>
              <a
                href={SITE_CONFIG.taxReference.referenceGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                BDTaxation Reference (bdtaxation.com) →
              </a>
            </CardContent>
          </Card>
        </section>

        {/* 12-Phase Roadmap */}
        <section id="roadmap" className="scroll-mt-20">
          <Card>
            <CardHeader>
              <CardTitle>12-Phase Engineering Roadmap</CardTitle>
              <CardDescription>
                Structured, database-verified rollout from architecture foundation to production deployment.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {DEVELOPMENT_PHASES.map((item) => {
                const done = item.status === "completed";
                return (
                  <div
                    key={item.phase}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950/60"
                  >
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-slate-500">
                        Phase {item.phase}
                      </span>
                      <p className="truncate font-medium">{item.title}</p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      </main>

      <footer className="border-t border-slate-200/80 py-6 text-center text-xs text-slate-500 dark:border-zinc-800/80 dark:text-zinc-400">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <span>© 2026 {SITE_CONFIG.name}. Original FinTech Architecture for Bangladesh.</span>
          <div className="flex items-center gap-4">
            <Link href="/api/health" className="hover:underline">
              System Health
            </Link>
            <Link href="/dashboard" className="hover:underline">
              Dashboard Shell
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
