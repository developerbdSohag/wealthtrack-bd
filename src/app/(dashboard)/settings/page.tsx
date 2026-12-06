"use client";

import * as React from "react";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Download, Lock, ShieldAlert, Trash2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { useUiStore } from "@/store/ui-store";
import type { SupportedCurrency, SupportedLanguage } from "@/types/finance";
import type { TaxpayerCategory } from "@/services/bd-tax-preview";

interface ProfileData {
  id: string;
  name: string;
  email: string;
  role: string;
  provider: string;
  emailVerified: string | null;
  maskedTin: string | null;
  encryptionConfigured: boolean;
  preferences: {
    currency: SupportedCurrency;
    language: SupportedLanguage;
    financialYearStart: 7 | 1;
    taxpayerCategory: TaxpayerCategory;
  };
}

export default function SettingsPage() {
  const { status } = useSession();
  const setUiLanguage = useUiStore((s) => s.setLanguage);

  const [loaded, setLoaded] = React.useState(false);
  const [profile, setProfile] = React.useState<ProfileData | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [name, setName] = React.useState("");
  const [currency, setCurrency] = React.useState<SupportedCurrency>("BDT");
  const [language, setLanguage] = React.useState<SupportedLanguage>("en");
  const [fyStart, setFyStart] = React.useState<7 | 1>(7);
  const [taxCategory, setTaxCategory] = React.useState<TaxpayerCategory>("general");
  const [tinInput, setTinInput] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deletePassword, setDeletePassword] = React.useState("");

  React.useEffect(() => {
    if (status !== "authenticated") {
      return;
    }

    let cancelled = false;
    fetch("/api/user/profile")
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          data?: ProfileData;
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success && json.data) {
          setProfile(json.data);
          setName(json.data.name);
          setCurrency(json.data.preferences.currency);
          setLanguage(json.data.preferences.language);
          setFyStart(json.data.preferences.financialYearStart);
          setTaxCategory(json.data.preferences.taxpayerCategory);
        } else {
          setErrorMsg(json.error?.message || "Unable to load profile.");
        }
      })
      .catch(() => {
        if (!cancelled) setErrorMsg("Network error loading profile.");
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          preferences: {
            currency,
            language,
            financialYearStart: fyStart,
            taxpayerCategory: taxCategory,
          },
          ...(tinInput ? { tin: tinInput } : {}),
        }),
      });
      const json = (await res.json()) as {
        success: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.success) {
        toast.error(json.error?.message || "Failed to update settings.");
        return;
      }
      setUiLanguage(language);
      setTinInput("");
      toast.success("Profile & preferences saved.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    const res = await fetch("/api/user/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        confirmationText: "DELETE",
        ...(deletePassword ? { password: deletePassword } : {}),
      }),
    });
    const json = (await res.json()) as {
      success: boolean;
      error?: { message?: string };
    };
    if (!res.ok || !json.success) {
      toast.error(json.error?.message || "Unable to delete account.");
      return;
    }
    toast.success("Your account has been permanently deleted.");
    await signOut({ callbackUrl: "/" });
  };

  if (status === "loading" || (status === "authenticated" && !loaded)) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (status !== "authenticated") {
    return (
      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <Lock className="mb-2 h-6 w-6 text-emerald-600" />
          <CardTitle>Sign in to manage your account settings</CardTitle>
          <CardDescription>
            Profile preferences, encrypted e-TIN storage, personal data exports, and account deletion require an authenticated session.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button asChild variant="emerald">
            <Link href="/login">Sign In</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/register">Create Account</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (errorMsg || !profile) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Settings Unavailable</CardTitle>
          <CardDescription>{errorMsg || "Profile could not be loaded."}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
            Account &amp; Preferences
          </h1>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            Manage your profile, Bangladesh financial year, language, encrypted e-TIN, and data privacy.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={profile.emailVerified ? "emerald" : "amber"}>
            <UserCheck className="h-3 w-3" />
            {profile.emailVerified ? "Email Verified" : "Email Unverified"}
          </Badge>
          <Badge variant="indigo" className="uppercase">
            Role: {profile.role}
          </Badge>
        </div>
      </div>

      <form onSubmit={handleSave} className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Profile &amp; Regional Settings</CardTitle>
            <CardDescription>
              Signed in as {profile.email} ({profile.provider})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="settings-name">Full Name</Label>
              <Input
                id="settings-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="settings-currency">Primary Currency</Label>
                <select
                  id="settings-currency"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as SupportedCurrency)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="BDT">BDT (৳) — Bangladeshi Taka</option>
                  <option value="USD">USD ($) — US Dollar</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-lang">Interface Language</Label>
                <select
                  id="settings-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="en">English</option>
                  <option value="bn">বাংলা (Bangla)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-fy">Financial Year Start</Label>
                <select
                  id="settings-fy"
                  value={fyStart}
                  onChange={(e) => setFyStart(Number(e.target.value) as 7 | 1)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value={7}>July – June (Bangladesh NBR FY)</option>
                  <option value={1}>January – December</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="settings-tax-cat">Default Taxpayer Category</Label>
                <select
                  id="settings-tax-cat"
                  value={taxCategory}
                  onChange={(e) => setTaxCategory(e.target.value as TaxpayerCategory)}
                  className="flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <option value="general">General Taxpayer</option>
                  <option value="woman_senior">Woman / Senior Citizen (65+)</option>
                  <option value="disabled_third_gender">Disabled / Third-Gender</option>
                  <option value="freedom_fighter">Gazetted Fighter</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="settings-tin">
                Bangladesh e-TIN (AES-256-GCM Encrypted){" "}
                {profile.maskedTin ? `· Current: ${profile.maskedTin}` : ""}
              </Label>
              <Input
                id="settings-tin"
                placeholder="Enter 10–12 digit e-TIN to store encrypted"
                value={tinInput}
                onChange={(e) => setTinInput(e.target.value)}
                disabled={!profile.encryptionConfigured}
              />
              {!profile.encryptionConfigured && (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  Add ENCRYPTION_KEY (16+ chars) to environment variables to enable encrypted e-TIN storage.
                </p>
              )}
            </div>

            <Button type="submit" variant="emerald" disabled={saving}>
              {saving ? "Saving..." : "Save Settings"}
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader>
              <CardTitle>Personal Data Export</CardTitle>
              <CardDescription>
                Download a portable JSON archive of your account profile and settings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <a href="/api/user/export">
                  <Download className="h-4 w-4" />
                  Export My Data (JSON)
                </a>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-rose-200 dark:border-rose-900/60">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                <ShieldAlert className="h-4 w-4" />
                Danger Zone
              </CardTitle>
              <CardDescription>
                Permanently delete your account and authentication tokens.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {profile.provider === "credentials" && (
                <div className="space-y-1.5">
                  <Label htmlFor="delete-pwd">Current Password</Label>
                  <Input
                    id="delete-pwd"
                    type="password"
                    placeholder="Enter password to confirm"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                  />
                </div>
              )}
              <Button
                type="button"
                variant="destructive"
                className="w-full"
                onClick={() => setDeleteDialogOpen(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete Account
              </Button>
            </CardContent>
          </Card>
        </div>
      </form>

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Delete your WealthTrack BD account?"
        description="This action permanently erases your user account and cannot be undone."
        confirmLabel="Yes, Delete Permanently"
        destructive
        onConfirm={handleDeleteAccount}
      />
    </div>
  );
}
