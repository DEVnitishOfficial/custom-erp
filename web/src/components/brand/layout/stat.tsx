import { Check } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Skeleton } from "../primitives/misc";
import { typography } from "../tokens/typography";

/* ── StatGrid and Stat ──────────────────────────────────────────────────── */

/**
 * The row of key numbers at the top of a dashboard (Revenue · Receivables
 * · Purchases · Payables), in one box split by thin lines. Cells wrap to new
 * rows on narrow screens, at least 200px each.
 *
 *   <StatGrid>
 *     <Stat label="Receivables" value="₹3.2L" note="₹1.3L past due" tone="danger" />
 *   </StatGrid>
 */
function StatGrid({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      data-slot="stat-grid"
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] overflow-hidden rounded-card border border-line-soft bg-surface shadow-card",
        className,
      )}
      {...props}
    />
  );
}

const noteTones = {
  neutral: "text-subtle",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
} as const;

/**
 * One number. `value` comes formatted (formatCurrency from @/lib/format);
 * `tone` colours the note: danger for "past due", warning for "due this week".
 */
function Stat({
  label,
  value,
  note,
  tone = "neutral",
  loading = false,
  className,
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  note?: React.ReactNode;
  tone?: keyof typeof noteTones;
  loading?: boolean;
  className?: string;
}) {
  return (
    // Each cell draws its right and bottom line; -1px margins hide the lines
    // on the outer edge under the grid's border.
    <div className={cn("-mb-px -mr-px border-b border-r border-line-soft px-5 py-4", className)}>
      <dt className="text-label font-medium text-subtle">{label}</dt>
      <dd className={cn(typography.stat, "mb-1 mt-1.5")}>
        {loading ? <Skeleton className="h-8 w-28" aria-label="Loading" /> : value}
      </dd>
      {note && !loading && <dd className={cn("text-small", noteTones[tone])}>{note}</dd>}
    </div>
  );
}

/* ── ProgressSteps ──────────────────────────────────────────────────────── */

/**
 * Where a document is in its flow, as on Lumen's sales order:
 * Quoted ✓ → Confirmed → Delivered → Invoiced → Paid.
 * `current` is the index of the step in progress; steps before it are done.
 * Pass steps.length when every step is done.
 *
 * The screen works out `current` from ERPNext fields (status, per_delivered,
 * per_billed); this component only draws it.
 */
function ProgressSteps({
  steps,
  current,
  label,
  className,
}: {
  steps: string[];
  current: number;
  /** Name for screen readers, e.g. "Order progress". */
  label: string;
  className?: string;
}) {
  return (
    <ol aria-label={label} className={cn("flex flex-wrap gap-1.5", className)}>
      {steps.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li
            key={step}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex flex-[1_1_100px] items-center gap-2 border-t-3 pt-3 text-body",
              done || active ? "border-brand text-ink" : "border-line-soft text-subtle",
              active ? "font-bold" : "font-medium",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full text-caption font-bold",
                done ? "bg-brand text-white" : "bg-surface-muted text-muted",
              )}
            >
              {done ? <Check className="size-3 stroke-3" /> : i + 1}
            </span>
            {step}
            {done && <span className="sr-only">(done)</span>}
          </li>
        );
      })}
    </ol>
  );
}

export { ProgressSteps, Stat, StatGrid };
