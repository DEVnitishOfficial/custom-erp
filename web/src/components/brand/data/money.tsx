import type * as React from "react";

import { cn } from "@/lib/cn";
import { formatCurrency } from "@/lib/format";

import { Skeleton } from "../primitives/misc";
import { typography } from "../tokens/typography";

/**
 * An amount in Indian format: ₹1,23,456.00. Digits have equal width, so
 * amounts line up in a right-aligned column.
 *   <Amount value={row.grand_total} />
 *   <Amount value={row.outstanding_amount} currency={row.currency} />
 */
function Amount({
  value,
  currency = "INR",
  precision = 2,
  className,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  value: number | null | undefined;
  currency?: string;
  precision?: number;
}) {
  if (value == null) return <span className={cn("text-subtle", className)}>–</span>;
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)} {...props}>
      {formatCurrency(value, currency, precision)}
    </span>
  );
}

type TotalsRow = {
  label: React.ReactNode;
  /** An amount, formatted with the panel's currency. */
  value?: number | null;
  /** Text instead of an amount, e.g. the amount in words. */
  text?: React.ReactNode;
  /** The final line: larger and bold (Grand Total, Net Payable). */
  emphasis?: boolean;
  /** A detail line: smaller, lighter (each tax row). */
  muted?: boolean;
};

/**
 * The totals block under a document's items: net total, each tax, grand
 * total, in words. The numbers always come from ERPNext (the document, or
 * our preview API while editing), never from maths in the browser.
 *
 *   <TotalsPanel rows={[
 *     { label: "Net total", value: doc.net_total },
 *     ...doc.taxes.map((t) => ({ label: t.description, value: t.tax_amount, muted: true })),
 *     { label: "Grand total", value: doc.grand_total, emphasis: true },
 *     { label: "In words", text: doc.in_words, muted: true },
 *   ]} />
 */
function TotalsPanel({
  rows,
  currency = "INR",
  loading = false,
  className,
}: {
  rows: TotalsRow[];
  currency?: string;
  /** While ERPNext recalculates: amounts become placeholders. */
  loading?: boolean;
  className?: string;
}) {
  return (
    <dl
      aria-busy={loading || undefined}
      className={cn("w-full space-y-2 rounded-card border border-line-soft bg-surface-raised p-4 sm:max-w-sm", className)}
    >
      {rows.map((row, i) => (
        <div
          key={i}
          className={cn(
            "flex items-baseline justify-between gap-6",
            row.emphasis && "mt-1 border-t border-line pt-3",
          )}
        >
          <dt className={cn(row.emphasis ? typography["section-title"] : row.muted ? typography.small : typography.body)}>
            {row.label}
          </dt>
          <dd
            className={cn(
              "text-right tabular-nums",
              row.emphasis ? "text-lead font-bold text-ink" : row.muted ? "text-small text-subtle" : "text-body text-ink",
            )}
          >
            {row.text != null ? (
              row.text
            ) : loading ? (
              <Skeleton className="ml-auto h-4 w-20" />
            ) : (
              <Amount value={row.value} currency={currency} />
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export { Amount, type TotalsRow, TotalsPanel };
