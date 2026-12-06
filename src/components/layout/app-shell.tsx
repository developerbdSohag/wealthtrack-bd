"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  Activity,
  ArrowLeftRight,
  Calculator,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  Plus,
  Settings,
  Target,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { APP_NAV_ITEMS, SITE_CONFIG } from "@/config/site";
import { useDictionary } from "@/lib/i18n/use-dictionary";
import { useUiStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { LanguageToggle } from "@/components/shared/language-toggle";

const ICON_MAP = {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  PieChart,
  TrendingUp,
  Activity,
  Target,
  CreditCard,
  FileSpreadsheet,
  Calculator,
  Settings,
} as const;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const { t } = useDictionary();
  const sidebarCollapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const mobileNavOpen = useUiStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useUiStore((s) => s.setMobileNavOpen);

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-zinc-950">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden border-r border-slate-200/90 bg-white transition-all duration-200 md:flex md:flex-col dark:border-zinc-800/90 dark:bg-zinc-900",
          sidebarCollapsed ? "w-[74px]" : "w-64"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4 dark:border-zinc-800/80">
          <Link href="/" className="flex items-center gap-2.5 overflow-hidden font-bold">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Layers className="h-5 w-5" />
            </span>
            {!sidebarCollapsed && (
              <span className="truncate text-sm font-bold tracking-tight">
                {SITE_CONFIG.name}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Toggle sidebar"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = ICON_MAP[item.icon];
            const label = t.shell[item.key];
            const isActive =
              (item.key === "overview" && pathname === "/dashboard") ||
              (item.key === "transactions" && pathname === "/transactions") ||
              (item.key === "accounts" && pathname === "/accounts") ||
              (item.key === "budgets" && pathname === "/budgets") ||
              (item.key === "investments" && pathname === "/investments") ||
              (item.key === "market" && pathname === "/market") ||
              (item.key === "goals" && pathname === "/goals") ||
              (item.key === "liabilities" && pathname === "/liabilities") ||
              (item.key === "reports" && pathname === "/reports") ||
              (item.key === "tax" && pathname === "/tax") ||
              (item.key === "settings" && pathname === "/settings");
            return (
              <Link
                key={item.key}
                href={item.href}
                title={sidebarCollapsed ? label : undefined}
                className={cn(
                  "flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                )}
              >
                <span className="flex items-center gap-3 overflow-hidden">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                </span>
                {!sidebarCollapsed && item.phase > 11 && (
                  <span className="font-mono text-[10px] text-slate-400">
                    P{item.phase}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {!sidebarCollapsed && (
          <div className="border-t border-slate-200/80 p-4 dark:border-zinc-800/80">
            {status === "authenticated" && session?.user ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate font-semibold">{session.user.name}</p>
                  <Badge variant="emerald" className="text-[10px] uppercase">
                    {session.user.role}
                  </Badge>
                </div>
                <p className="mt-0.5 truncate text-slate-500 dark:text-zinc-400">
                  {session.user.email}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 w-full"
                  onClick={() => signOut({ callbackUrl: "/" })}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-950">
                <p className="font-semibold">Guest Preview</p>
                <p className="mt-1 text-slate-500 dark:text-zinc-400">
                  Sign in to access your encrypted personal finance workspace.
                </p>
                <Button asChild variant="emerald" size="sm" className="mt-3 w-full">
                  <Link href="/login">{t.nav.signIn}</Link>
                </Button>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white p-4 shadow-xl dark:bg-zinc-900">
            <div className="flex items-center justify-between pb-4">
              <Link
                href="/"
                className="flex items-center gap-2 font-bold"
                onClick={() => setMobileNavOpen(false)}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Layers className="h-4 w-4" />
                </span>
                <span>{SITE_CONFIG.name}</span>
              </Link>
              <button
                type="button"
                aria-label="Close navigation menu"
                onClick={() => setMobileNavOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-zinc-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto">
              {APP_NAV_ITEMS.map((item) => {
                const Icon = ICON_MAP[item.icon];
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {t.shell[item.key]}
                    </span>
                    {item.phase > 3 && (
                      <Badge variant="outline" className="text-[10px]">
                        P{item.phase}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex flex-1 flex-col pb-16 md:pb-0">
        <header className="glass-surface sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 px-4 sm:px-6 dark:border-zinc-800/80">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 md:hidden dark:border-zinc-800 dark:text-zinc-300"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold sm:text-base">
                {pathname === "/settings"
                  ? t.shell.settings
                  : pathname === "/accounts"
                    ? t.shell.accounts
                    : pathname === "/transactions"
                      ? t.shell.transactions
                      : pathname === "/budgets"
                        ? t.shell.budgets
                        : pathname === "/investments"
                          ? t.shell.investments
                          : pathname === "/market"
                            ? t.shell.market
                            : pathname === "/goals"
                              ? t.shell.goals
                              : pathname === "/liabilities"
                                ? t.shell.liabilities
                                : pathname === "/reports"
                                  ? t.shell.reports
                                  : pathname === "/tax"
                                    ? t.shell.tax
                                    : t.shell.overview}
              </span>
              <Badge variant="emerald" className="hidden sm:inline-flex">
                {status === "authenticated" ? "Authenticated" : "All 12 Phases Ready"}
              </Badge>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button asChild variant="emerald" size="sm">
              <Link href="/transactions">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Quick Entry</span>
              </Link>
            </Button>
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav className="glass-surface fixed right-0 bottom-0 left-0 z-40 grid grid-cols-5 border-t border-slate-200/90 py-1.5 md:hidden dark:border-zinc-800/90">
        {(
          [
            { key: "overview", href: "/dashboard", icon: LayoutDashboard },
            { key: "accounts", href: "/accounts", icon: Wallet },
            { key: "transactions", href: "/transactions", icon: ArrowLeftRight },
            { key: "settings", href: "/settings", icon: Settings },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.key}
              href={tab.href}
              className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium text-slate-600 dark:text-zinc-300"
            >
              <Icon className="h-4 w-4" />
              <span className="truncate max-w-[64px]">{t.shell[tab.key]}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-medium text-slate-600 dark:text-zinc-300"
        >
          <Menu className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
