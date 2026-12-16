"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Button } from "../primitives/button";
import { Input, type InputProps } from "../primitives/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../primitives/select";
import { Tabs, TabsList, TabsTrigger } from "../primitives/tabs";
import { typography } from "../tokens/typography";

/* ── StatusTabs ─────────────────────────────────────────────────────────── */

type StatusTab = { value: string; label: string; count?: number };

/**
 * The status tabs above a list (All · Unpaid · Partial · Overdue · Paid).
 * Only the tab row: the list below is filtered by the screen.
 *   <StatusTabs tabs={tabs} value={status} onValueChange={setStatus} label="Invoice status" />
 */
function StatusTabs({
  tabs,
  value,
  onValueChange,
  label,
  className,
}: {
  tabs: StatusTab[];
  value: string;
  onValueChange: (value: string) => void;
  /** Name for screen readers. */
  label: string;
  className?: string;
}) {
  return (
    <Tabs value={value} onValueChange={onValueChange} activationMode="manual">
      <TabsList aria-label={label} className={className}>
        {tabs.map((t) => (
          <TabsTrigger key={t.value} value={t.value} count={t.count}>
            {t.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/* ── SearchInput ────────────────────────────────────────────────────────── */

/**
 * The search box of a list, with a clear button. Debounce the search in the
 * screen (wait ~300 ms after typing stops) before asking ERPNext.
 */
function SearchInput({
  value,
  onValueChange,
  className,
  placeholder = "Search",
  ...props
}: Omit<InputProps, "value" | "onChange" | "leading" | "trailing"> & {
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <div className={cn("relative w-full sm:w-72", className)}>
      <Input
        type="search"
        value={value}
        placeholder={placeholder}
        leading={<Search />}
        className="pr-9 [&::-webkit-search-cancel-button]:hidden"
        onChange={(e) => onValueChange(e.currentTarget.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && value) {
            e.preventDefault();
            onValueChange("");
          }
        }}
        {...props}
      />
      {value && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Clear search"
          className="absolute right-1 top-1/2 size-8 -translate-y-1/2"
          onClick={() => onValueChange("")}
        >
          <X />
        </Button>
      )}
    </div>
  );
}

/* ── FilterBar ──────────────────────────────────────────────────────────── */

/**
 * The row between the status tabs and the table: search and filters on the
 * left, actions (Export) on the right. Wraps on small screens.
 *   <FilterBar actions={<Button variant="secondary" size="sm">Export</Button>}>
 *     <SearchInput ... />
 *     <DateRangeButton ... />
 *   </FilterBar>
 */
function FilterBar({
  children,
  actions,
  className,
}: {
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      <div className="flex flex-1 flex-wrap items-center gap-3">{children}</div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ── BulkActionBar ──────────────────────────────────────────────────────── */

/**
 * Replaces the FilterBar while rows are selected: "3 selected", actions for
 * them, and a way to clear the selection.
 *   {selected.length > 0 ? (
 *     <BulkActionBar count={selected.length} onClear={() => setSelected([])}>
 *       <Button size="sm" variant="secondary">Send reminder</Button>
 *     </BulkActionBar>
 *   ) : <FilterBar>...</FilterBar>}
 */
function BulkActionBar({
  count,
  onClear,
  children,
  className,
}: {
  count: number;
  onClear: () => void;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="region"
      aria-label="Actions for selected rows"
      className={cn(
        "flex min-h-10 flex-wrap items-center gap-3 rounded-input bg-brand-tint px-3 py-1.5",
        "animate-pop-in",
        className,
      )}
    >
      <span aria-live="polite" className="text-body font-semibold text-brand-darker">
        {count} selected
      </span>
      <Button variant="link" size="sm" onClick={onClear}>
        Clear
      </Button>
      <div className="ml-auto flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/* ── Pagination ─────────────────────────────────────────────────────────── */

/**
 * Paging under a list. ERPNext pages with `limit_start` and `limit_page_length`.
 * Give `total` (from frappe.client.get_count) to show "1–20 of 135"; without
 * it, pass `hasMore` and it shows "1–20".
 */
function Pagination({
  page,
  pageSize,
  total,
  hasMore,
  onPageChange,
  onPageSizeChange,
  pageSizes = [20, 50, 100],
  className,
}: {
  /** 1-based. */
  page: number;
  pageSize: number;
  total?: number;
  hasMore?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizes?: number[];
  className?: string;
}) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = total != null ? Math.min(page * pageSize, total) : page * pageSize;
  const canNext = total != null ? to < total : Boolean(hasMore);

  return (
    <nav aria-label="Pages" className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <p className={typography.small} aria-live="polite">
        {total != null ? `${from}–${to} of ${total.toLocaleString("en-IN")}` : `${from}–${to}`}
      </p>
      <div className="flex items-center gap-3">
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span className={typography.small}>Rows</span>
            <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
              <SelectTrigger size="sm" className="w-18" aria-label="Rows per page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizes.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="flex items-center gap-1">
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            aria-label="Next page"
            disabled={!canNext}
            onClick={() => onPageChange(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
    </nav>
  );
}

/* ── EmptyState ─────────────────────────────────────────────────────────── */

/**
 * What a list shows when it has no rows. Say why, and offer the next step.
 *   No data yet:   <EmptyState icon={<FileText />} title="No invoices yet"
 *                    description="Invoices you create appear here." action={<Button>New invoice</Button>} />
 *   No matches:    <EmptyState title="No invoices match" description="Try another search or status."
 *                    action={<Button variant="secondary" onClick={clearFilters}>Clear filters</Button>} />
 */
function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 px-6 py-12 text-center", className)}>
      {icon && (
        <div className="mb-1 flex size-11 items-center justify-center rounded-card bg-surface-muted text-lilac-700 [&_svg]:size-5">
          {icon}
        </div>
      )}
      <p className={typography["section-title"]}>{title}</p>
      {description && <p className={cn(typography["body-muted"], "max-w-sm")}>{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export { BulkActionBar, EmptyState, FilterBar, Pagination, SearchInput, type StatusTab, StatusTabs };
