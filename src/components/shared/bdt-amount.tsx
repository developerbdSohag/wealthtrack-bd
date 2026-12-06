import { formatBDT, formatCompactBDT } from "@/lib/formatters/bdt";
import { cn } from "@/lib/utils";

interface BdtAmountProps {
  amount: number;
  compact?: boolean;
  showDecimals?: boolean;
  className?: string;
}

export function BdtAmount({
  amount,
  compact = false,
  showDecimals = false,
  className,
}: BdtAmountProps) {
  return (
    <span
      className={cn("font-mono tabular-nums-bd", className)}
      title={formatBDT(amount, { showDecimals: true })}
    >
      {compact
        ? formatCompactBDT(amount)
        : formatBDT(amount, { showDecimals })}
    </span>
  );
}
