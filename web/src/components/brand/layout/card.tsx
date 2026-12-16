import * as React from "react";

import { cn } from "@/lib/cn";

import { typography } from "../tokens/typography";

/* ── Card ───────────────────────────────────────────────────────────────── */

/**
 * The white box that holds most content (Lumen: 12px corners, soft border).
 *
 *   <Card>
 *     <CardHeader title="Action required" actions={<Button variant="link">View all</Button>} />
 *     <CardBody>...</CardBody>
 *     <CardFooter><Button>Save</Button></CardFooter>
 *   </Card>
 */
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn("min-w-0 overflow-hidden rounded-card border border-line-soft bg-surface shadow-card", className)}
      {...props}
    />
  );
}

/** Title row of a card, with a line under it. `as` sets the heading level (h2 by default). */
function CardHeader({
  title,
  description,
  actions,
  as: Tag = "h2",
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  as?: "h2" | "h3";
  className?: string;
}) {
  return (
    <div
      data-slot="card-header"
      className={cn("flex flex-wrap items-center justify-between gap-3 border-b border-line-soft px-5 py-3.5", className)}
    >
      <div className="min-w-0">
        <Tag className={typography["section-title"]}>{title}</Tag>
        {description && <p className={cn(typography.small, "mt-0.5")}>{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Card content with 20px padding. `flush` removes it, for tables and lists that run edge to edge. */
function CardBody({ flush = false, className, ...props }: React.ComponentProps<"div"> & { flush?: boolean }) {
  return <div data-slot="card-body" className={cn(!flush && "p-5", className)} {...props} />;
}

/** Buttons at the bottom of a card, on a light grey band. */
function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex flex-wrap items-center justify-end gap-2.5 border-t border-line-soft bg-surface-raised px-5 py-3.5",
        className,
      )}
      {...props}
    />
  );
}

/* ── CardList ───────────────────────────────────────────────────────────── */

/**
 * Rows inside a card, e.g. Lumen's "Action required" (IRN rejected · INV-003
 * · Review). Put it in <CardBody flush>.
 */
function CardList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul role="list" data-slot="card-list" className={cn("divide-y divide-line-soft", className)} {...props} />;
}

function CardListItem({
  title,
  description,
  aside,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  /** Right side: an amount, a status or a link button. */
  aside?: React.ReactNode;
  className?: string;
}) {
  return (
    <li className={cn("flex items-center justify-between gap-3 px-5 py-3", className)}>
      <div className="min-w-0">
        <div className={cn(typography["body-strong"], "truncate")}>{title}</div>
        {description && <div className={cn(typography.small, "mt-0.5 truncate")}>{description}</div>}
      </div>
      {aside && <div className="flex shrink-0 items-center gap-2.5 text-body font-semibold">{aside}</div>}
    </li>
  );
}

/* ── DescriptionList ────────────────────────────────────────────────────── */

/**
 * Label and value pairs on a document screen (Billed to · Invoice date · Due
 * date). Columns fill the width, at least 160px each.
 */
function DescriptionList({
  items,
  className,
}: {
  items: { label: React.ReactNode; value: React.ReactNode }[];
  className?: string;
}) {
  return (
    <dl className={cn("grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-4", className)}>
      {items.map((item, i) => (
        <div key={i} className="min-w-0">
          <dt className="text-body text-subtle">{item.label}</dt>
          <dd className="mt-0.5 break-words text-body font-semibold text-ink">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export { Card, CardBody, CardFooter, CardHeader, CardList, CardListItem, DescriptionList };
