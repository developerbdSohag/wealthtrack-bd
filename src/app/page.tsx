import Link from "next/link";
import { CheckCircle2, Clock, Database, LineChart, ShieldCheck, Wallet } from "lucide-react";
import { DEVELOPMENT_PHASES, SITE_CONFIG } from "@/config/site";
import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";

export default function HomePage() {
  const sampleWealthTarget = 1_00_00_000;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-4 border-b border-slate-200 pb-8 dark:border-zinc-800">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/60 dark:text-emerald-300">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Phase 1 Complete — Architecture &amp; Environment Foundation
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {SITE_CONFIG.name}
        </h1>
        <p className="max-w-3xl text-base text-slate-600 dark:text-zinc-400">
          {SITE_CONFIG.description}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/api/health"
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Database className="h-4 w-4" />
            Check /api/health
          </Link>
          <span className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-xs text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            BDT Formatter Target: {formatBDT(sampleWealthTarget)} ({formatCompactBDT(sampleWealthTarget)})
          </span>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <Wallet className="mb-3 h-5 w-5 text-emerald-600" />
          <h2 className="text-sm font-semibold">BD-First Ledger &amp; MFS</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            Cash, Bank, bKash, Nagad, Rocket, Credit Cards, DPS, FDR, and Sanchayapatra with internal transfer isolation.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <LineChart className="mb-3 h-5 w-5 text-indigo-600" />
          <h2 className="text-sm font-semibold">DSE &amp; CSE Market Adapter</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            Pluggable exchange data architecture for Dhaka &amp; Chittagong Stock Exchanges with strict source provenance.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <ShieldCheck className="mb-3 h-5 w-5 text-amber-600" />
          <h2 className="text-sm font-semibold">Versioned NBR Tax Engine</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-zinc-400">
            Assessment-year versioned tax slabs, Labour Act benefits, and Section 78 rebate estimates.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-base font-semibold">12-Phase Implementation Roadmap</h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {DEVELOPMENT_PHASES.map((item) => {
            const done = item.status === "completed";
            return (
              <div
                key={item.phase}
                className="flex items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-sm dark:border-zinc-800 dark:bg-zinc-950/60"
              >
                {done ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Clock className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div className="min-w-0">
                  <span className="font-mono text-xs text-slate-500">Phase {item.phase}</span>
                  <p className="truncate font-medium text-slate-800 dark:text-zinc-200">
                    {item.title}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
