import * as React from "react";

import { cn } from "@/lib/cn";

import { typography } from "../tokens/typography";

/* ── Page ───────────────────────────────────────────────────────────────── */

/**
 * The body of a screen, inside AppShell: centred, at most 1200px wide, with
 * Lumen's spacing (20px between blocks). `narrow` (768px) suits settings
 * and simple forms.
 *
 *   <Page>
 *     <PageHeader title="Sales invoices" actions={<Button>New invoice</Button>} />
 *     <Card>...</Card>
 *   </Page>
 */
function Page({
  width = "default",
  className,
  ...props
}: React.ComponentProps<"div"> & { width?: "default" | "narrow" }) {
  return (
    <div
      data-slot="page"
      className={cn(
        "mx-auto flex w-full flex-col gap-5 px-4 pb-9 pt-6 sm:px-7",
        width === "default" ? "max-w-page" : "max-w-3xl",
        className,
      )}
      {...props}
    />
  );
}

/* ── PageHeader ─────────────────────────────────────────────────────────── */

/**
 * The page title (the only h1), a line under it, and the page's main
 * buttons on the right. On a document, put its status next to the title:
 *   <PageHeader title="SINV-26-00012" status={<StatusPill status="Unpaid" />}
 *     description="Nova Systems" actions={<Button>Record payment</Button>} />
 */
function PageHeader({
  title,
  description,
  status,
  actions,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  status?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div data-slot="page-header" className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className={cn(typography["page-title"], "min-w-0 break-words")}>{title}</h1>
          {status}
        </div>
        {description && <p className={cn(typography["body-muted"], "mt-1")}>{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ── PageSection ────────────────────────────────────────────────────────── */

/**
 * A titled block of the page whose content is not in one card, e.g. "All
 * orders" above a list (Lumen puts the title outside the card).
 */
function PageSection({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className={cn("min-w-0", className)}>
      <div className="mb-2.5 flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <h2 id={id} className={typography["section-title"]}>
            {title}
          </h2>
          {description && <p className={cn(typography.small, "mt-0.5")}>{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

/* ── PageColumns ────────────────────────────────────────────────────────── */

/**
 * Main content with a side column, as on Lumen's document screens (the
 * invoice on the left, payments and activity on the right). The side column
 * drops below the main one on screens narrower than lg.
 */
function PageColumns({
  aside,
  stickyAside = false,
  children,
  className,
}: {
  aside: React.ReactNode;
  /** Keep the side column in view while the main one scrolls (e.g. totals beside a long form). */
  stickyAside?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]", className)}>
      <div className="flex min-w-0 flex-col gap-5">{children}</div>
      <aside
        className={cn(
          "flex min-w-0 flex-col gap-5",
          stickyAside && "lg:sticky lg:top-[calc(var(--topbar-height)+1.5rem)]",
        )}
      >
        {aside}
      </aside>
    </div>
  );
}

export { Page, PageColumns, PageHeader, PageSection };
