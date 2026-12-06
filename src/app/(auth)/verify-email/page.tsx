"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

function VerifyEmailInner() {
  const params = useSearchParams();
  const token = params.get("token") ?? "";
  const [status, setStatus] = React.useState<"pending" | "verified" | "error">(
    token ? "pending" : "error"
  );
  const [message, setMessage] = React.useState(
    token ? "Verifying your email address..." : "Missing verification token."
  );

  React.useEffect(() => {
    if (!token) return;
    let cancelled = false;

    fetch("/api/auth/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (res) => {
        const json = (await res.json()) as {
          success: boolean;
          error?: { message?: string };
        };
        if (cancelled) return;
        if (res.ok && json.success) {
          setStatus("verified");
          setMessage("Your email address has been verified.");
        } else {
          setStatus("error");
          setMessage(json.error?.message || "Verification link is invalid or expired.");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
          setMessage("Network error while verifying email.");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  return (
    <Card className="mx-auto w-full max-w-md text-center shadow-md">
      <CardHeader>
        <div className="mx-auto mb-2">
          {status === "verified" ? (
            <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          ) : status === "error" ? (
            <XCircle className="h-10 w-10 text-rose-600" />
          ) : null}
        </div>
        <CardTitle>Email Verification</CardTitle>
        <CardDescription>{message}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button asChild variant="emerald" className="w-full">
          <Link href="/dashboard">Continue to Dashboard</Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 dark:bg-zinc-950">
      <React.Suspense fallback={<div className="mx-auto text-sm">Verifying...</div>}>
        <VerifyEmailInner />
      </React.Suspense>
    </div>
  );
}
