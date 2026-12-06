import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
  onAction,
}: EmptyStateProps) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <Icon className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900 dark:text-zinc-100">
          {title}
        </h3>
        <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-zinc-400">
          {description}
        </p>
        {actionLabel && actionHref ? (
          <Button asChild variant="emerald" size="sm" className="mt-5">
            <Link href={actionHref}>{actionLabel}</Link>
          </Button>
        ) : actionLabel && onAction ? (
          <Button variant="emerald" size="sm" className="mt-5" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
