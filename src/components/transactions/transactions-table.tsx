"use client";

import * as React from "react";
import { flexRender } from "@tanstack/react-table";
import {
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useLegacyTable,
  type LegacyColumnDef,
} from "@tanstack/react-table/legacy";
import type { SortingState } from "@tanstack/react-table";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Repeat,
  Trash2,
} from "lucide-react";
import type { TransactionDto } from "@/services/transaction-service";
import { BdtAmount } from "@/components/shared/bdt-amount";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface TransactionsTableProps {
  data: TransactionDto[];
  onEdit: (tx: TransactionDto) => void;
  onDelete: (tx: TransactionDto) => void;
}

export function TransactionsTable({
  data,
  onEdit,
  onDelete,
}: TransactionsTableProps) {
  const [sorting, setSorting] = React.useState<SortingState>([
    { id: "date", desc: true },
  ]);

  const columns = React.useMemo<LegacyColumnDef<TransactionDto>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Date",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-slate-600 dark:text-zinc-400">
            {row.original.date.slice(0, 10)}
          </span>
        ),
      },
      {
        accessorKey: "category",
        header: "Category",
        cell: ({ row }) => {
          const tx = row.original;
          return (
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5">
                {tx.type === "income" ? (
                  <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-600" />
                ) : tx.type === "expense" ? (
                  <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" />
                ) : (
                  <ArrowLeftRight className="h-3.5 w-3.5 text-indigo-600" />
                )}
                <span className="font-medium">{tx.category}</span>
                {tx.isRecurring && (
                  <Badge variant="indigo" className="text-[10px] px-1.5 py-0">
                    <Repeat className="h-2.5 w-2.5" />
                    {tx.recurringFrequency}
                  </Badge>
                )}
              </div>
              {(tx.subcategory || tx.description) && (
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate max-w-[240px]">
                  {[tx.subcategory, tx.description].filter(Boolean).join(" · ")}
                </p>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "accountName",
        header: "Account",
        cell: ({ row }) => {
          const tx = row.original;
          return (
            <span className="text-xs text-slate-700 dark:text-zinc-300">
              {tx.type === "transfer" && tx.toAccountName
                ? `${tx.accountName} → ${tx.toAccountName}`
                : tx.accountName}
            </span>
          );
        },
      },
      {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => {
          const tx = row.original;
          return (
            <span
              className={cn(
                "font-semibold",
                tx.type === "income"
                  ? "text-emerald-600 dark:text-emerald-400"
                  : tx.type === "expense"
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-indigo-600 dark:text-indigo-400"
              )}
            >
              {tx.type === "income" ? "+" : tx.type === "expense" ? "−" : ""}
              <BdtAmount amount={tx.amount} showDecimals />
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Edit transaction"
              className="h-8 w-8"
              onClick={() => onEdit(row.original)}
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Delete transaction"
              className="h-8 w-8 text-rose-600 hover:text-rose-700 dark:text-rose-400"
              onClick={() => onDelete(row.original)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        ),
      },
    ],
    [onEdit, onDelete]
  );

  const table = useLegacyTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: {
      pagination: { pageIndex: 0, pageSize: 12 },
    },
  });

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-500 dark:border-zinc-800 dark:bg-zinc-950/60 dark:text-zinc-400">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th key={header.id} className="px-4 py-3 font-medium">
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          <ArrowUpDown className="h-3 w-3" />
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="px-4 py-3 align-middle">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
        <span>
          Showing page {table.getState().pagination.pageIndex + 1} of{" "}
          {Math.max(1, table.getPageCount())} ({data.length} records)
        </span>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
