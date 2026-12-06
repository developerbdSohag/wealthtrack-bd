"use client";

import * as React from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Layers, Lock, Mail, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { LanguageToggle } from "@/components/shared/language-toggle";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { useDictionary } from "@/lib/i18n/use-dictionary";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const registerSchema = loginSchema.extend({
  name: z.string().min(2, "Name must be at least 2 characters"),
});

type LoginValues = z.infer<typeof loginSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

export function AuthCard({ mode }: { mode: "login" | "register" }) {
  const { t } = useDictionary();
  const isRegister = mode === "register";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(isRegister ? registerSchema : loginSchema) as never,
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: LoginValues | RegisterValues) => {
    toast.info(t.auth.phase3Notice, {
      description: `Validated input for ${values.email}. Ready for Phase 3 Auth.js endpoint.`,
    });
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-10 dark:bg-zinc-950">
      <div className="mx-auto mb-6 flex w-full max-w-md items-center justify-between">
        <Button asChild variant="ghost" size="sm">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </Button>
        <div className="flex items-center gap-2">
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </div>

      <Card className="mx-auto w-full max-w-md shadow-md">
        <CardHeader className="space-y-2 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
            <Layers className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl">
            {isRegister ? t.auth.registerTitle : t.auth.loginTitle}
          </CardTitle>
          <CardDescription>
            {isRegister ? t.auth.registerSubtitle : t.auth.loginSubtitle}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() =>
              toast.info("Google OAuth connects in Phase 3", {
                description:
                  "Add GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET in .env.local during Phase 3.",
              })
            }
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27c3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10c5.35 0 9.25-3.67 9.25-9.09c0-1.15-.15-1.81-.15-1.81"
              />
            </svg>
            {t.auth.continueGoogle}
          </Button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200 dark:border-zinc-800" />
            <span className="mx-3 text-[11px] uppercase tracking-wider text-slate-400">
              or
            </span>
            <div className="flex-grow border-t border-slate-200 dark:border-zinc-800" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            {isRegister && (
              <div className="space-y-1.5">
                <Label htmlFor="auth-name">{t.auth.nameLabel}</Label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="auth-name"
                    placeholder="Md. Salahuddin"
                    className="pl-9"
                    {...register("name")}
                  />
                </div>
                {errors.name && (
                  <p className="text-xs text-rose-600">{errors.name.message}</p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="auth-email">{t.auth.emailLabel}</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                <Input
                  id="auth-email"
                  type="email"
                  placeholder="you@example.com"
                  className="pl-9"
                  {...register("email")}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-rose-600">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="auth-password">{t.auth.passwordLabel}</Label>
                {!isRegister && (
                  <button
                    type="button"
                    onClick={() =>
                      toast.info("Password reset flow activates in Phase 3.")
                    }
                    className="text-xs font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                  >
                    {t.auth.forgotPassword}
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
                <Input
                  id="auth-password"
                  type="password"
                  placeholder="••••••••"
                  className="pl-9"
                  {...register("password")}
                />
              </div>
              {errors.password && (
                <p className="text-xs text-rose-600">{errors.password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              variant="emerald"
              className="w-full"
              disabled={isSubmitting}
            >
              {isRegister ? t.nav.getStarted : t.nav.signIn}
            </Button>
          </form>

          <Badge variant="outline" className="w-full justify-center py-1.5 text-[11px] font-normal">
            {t.auth.phase3Notice}
          </Badge>

          <p className="text-center text-xs text-slate-500 dark:text-zinc-400">
            {isRegister ? t.auth.hasAccount : t.auth.noAccount}{" "}
            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              {isRegister ? t.nav.signIn : t.nav.getStarted}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
