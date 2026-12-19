"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown, CircleAlert } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Checkbox } from "../primitives/choice";
import { Skeleton } from "../primitives/misc";
import { focusRing, layer, motion } from "../tokens/interaction";

type Align = "left" | "right" | "center";

type DataColumn<T> = {
  /** Unique id. For sortable columns, the ERPNext field to sort by (e.g. "posting_date"). */
  key: string;
  header: React.ReactNode;
  /** How to show the cell. Default: the row's value for `key`. */
  cell?: (row: T) => React.ReactNode;
  /** Right-align numbers and amounts. */
  align?: Align;
  /** Width as a Tailwind class, e.g. "w-32". */
  width?: string;
  sortable?: boolean;
  /** Hide on small screens (below md). */
  hideOnMobile?: boolean;
  /** Keep the column in view while the others scroll sideways. For the first column of a wide table. */
  pinned?: boolean;
  className?: string;
};

type SortState = { field: string; order: "asc" | "desc" } | null;

type DataTableProps<T> = {
  /** Name for screen readers, e.g. "Sales invoices". */
  label: string;
  columns: DataColumn<T>[];
  rows: T[];
  /** Row id. Default: the row's ERPNext `name`. */
  getRowId?: (row: T) => string;

  /** Shows skeleton rows (first load) or dims the rows (reload). */
  loading?: boolean;
  /** An error message instead of the rows. */
  error?: React.ReactNode;
  /** Shown when there are no rows (use <EmptyState>). */
  empty?: React.ReactNode;

  /** Sorting is done by ERPNext: pass the state, reload on change. */
  sort?: SortState;
  onSortChange?: (sort: SortState) => void;

  /** Row selection with checkboxes (ids from getRowId). */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;

  /** Open a row: click, or Enter on a focused row. */
  onRowClick?: (row: T) => void;

  /** A last row, e.g. totals. Render <td> cells or use <DataTableFooterCell>. */
  footer?: React.ReactNode;
  className?: string;
};

const alignClass: Record<Align, string> = { left: "text-left", right: "text-right", center: "text-center" };

function defaultRowId(row: unknown): string {
  return String((row as { name?: unknown }).name ?? "");
}

/**
 * The Lumen list table: a white card, a light header row, 52px rows, light
 * dividers. Sorting and paging are done by ERPNext on the server: the table
 * shows the state and reports changes.
 *
 *   <DataTable
 *     label="Sales invoices"
 *     columns={[
 *       { key: "name", header: "Invoice", sortable: true, cell: (r) => <Text variant="body-strong">{r.name}</Text> },
 *       { key: "grand_total", header: "Amount", align: "right", sortable: true, cell: (r) => <Amount value={r.grand_total} /> },
 *       { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
 *     ]}
 *     rows={invoices}
 *     sort={sort} onSortChange={setSort}
 *     selected={selected} onSelectedChange={setSelected}
 *     onRowClick={(r) => router.push(`/sales/invoices/${r.name}`)}
 *     empty={<EmptyState title="No invoices yet" />}
 *   />
 */
function DataTable<T>({
  label,
  columns,
  rows,
  getRowId = defaultRowId,
  loading = false,
  error,
  empty,
  sort,
  onSortChange,
  selected,
  onSelectedChange,
  onRowClick,
  footer,
  className,
}: DataTableProps<T>) {
  const selectable = selected != null && onSelectedChange != null;
  const ids = rows.map(getRowId);
  const selectedOnPage = ids.filter((id) => selected?.includes(id));
  const allChecked = ids.length > 0 && selectedOnPage.length === ids.length;
  const someChecked = selectedOnPage.length > 0 && !allChecked;
  const columnCount = columns.length + (selectable ? 1 : 0);
  const firstLoad = loading && rows.length === 0;

  function toggleAll() {
    if (!selectable) return;
    onSelectedChange(allChecked ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])]);
  }

  function toggleRow(id: string) {
    if (!selectable) return;
    onSelectedChange(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  }

  function nextSort(field: string): SortState {
    if (sort?.field !== field) return { field, order: "desc" };
    return sort.order === "desc" ? { field, order: "asc" } : null;
  }

  return (
    <div
      data-slot="data-table"
      className={cn("overflow-hidden rounded-card border border-line-soft bg-surface shadow-card", className)}
    >
      <div className="relative overflow-x-auto">
        <table aria-label={label} aria-busy={loading || undefined} className="w-full border-collapse text-body">
          <thead className={cn("sticky top-0 bg-surface-raised", layer.sticky)}>
            <tr className="border-b border-line-soft">
              {selectable && (
                <th scope="col" className="w-12 px-4">
                  <Checkbox
                    aria-label="Select all rows on this page"
                    checked={allChecked ? true : someChecked ? "indeterminate" : false}
                    onCheckedChange={toggleAll}
                    disabled={rows.length === 0}
                  />
                </th>
              )}
              {columns.map((col) => {
                const active = sort?.field === col.key;
                const ariaSort = active ? (sort.order === "asc" ? "ascending" : "descending") : undefined;
                return (
                  <th
                    key={col.key}
                    scope="col"
                    aria-sort={col.sortable ? (ariaSort ?? "none") : undefined}
                    className={cn(
                      "h-11 whitespace-nowrap px-4 text-small font-semibold text-subtle",
                      alignClass[col.align ?? "left"],
                      col.width,
                      col.hideOnMobile && "hidden md:table-cell",
                      col.pinned && "sticky left-0 bg-surface-raised",
                    )}
                  >
                    {col.sortable && onSortChange ? (
                      <button
                        type="button"
                        onClick={() => onSortChange(nextSort(col.key))}
                        className={cn(
                          "-mx-1 inline-flex cursor-pointer items-center gap-1 rounded-check px-1 hover:text-ink",
                          col.align === "right" && "flex-row-reverse",
                          active && "text-ink",
                          focusRing.default,
                        )}
                      >
                        {col.header}
                        {active ? (
                          sort.order === "asc" ? (
                            <ArrowUp className="size-3.5" />
                          ) : (
                            <ArrowDown className="size-3.5" />
                          )
                        ) : (
                          <ChevronsUpDown className="size-3.5 opacity-50" />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className={cn(loading && !firstLoad && "opacity-60", motion.fast)}>
            {error ? (
              <tr>
                <td colSpan={columnCount} className="px-4 py-10">
                  <div role="alert" className="flex items-center justify-center gap-2 text-danger">
                    <CircleAlert className="size-4" /> {error}
                  </div>
                </td>
              </tr>
            ) : firstLoad ? (
              Array.from({ length: 5 }, (_, i) => (
                <tr key={i} className="h-13 border-b border-line-soft last:border-0">
                  {selectable && (
                    <td className="px-4">
                      <Skeleton className="size-4 rounded-check" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key} className={cn("px-4", col.hideOnMobile && "hidden md:table-cell")}>
                      <Skeleton className={cn("h-3.5", col.align === "right" ? "ml-auto w-16" : "w-24")} />
                    </td>
                  ))}
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className="px-4 py-2">
                  {empty ?? <p className="py-10 text-center text-subtle">Nothing to show.</p>}
                </td>
              </tr>
            ) : (
              rows.map((row) => {
                const id = getRowId(row);
                const isSelected = selected?.includes(id) ?? false;
                return (
                  <tr
                    key={id}
                    aria-selected={selectable ? isSelected : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === "Enter" && e.target === e.currentTarget) onRowClick(row);
                          }
                        : undefined
                    }
                    className={cn(
                      "h-13 border-b border-line-soft last:border-0",
                      onRowClick && "cursor-pointer hover:bg-surface-raised",
                      isSelected && "bg-brand-tint hover:bg-brand-tint",
                      onRowClick && "outline-none focus-visible:bg-surface-raised focus-visible:shadow-[inset_3px_0_0_var(--color-brand)]",
                      motion.fast,
                    )}
                  >
                    {selectable && (
                      <td className="w-12 px-4" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label={`Select ${id}`}
                          checked={isSelected}
                          onCheckedChange={() => toggleRow(id)}
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn(
                          "whitespace-nowrap px-4 text-ink",
                          alignClass[col.align ?? "left"],
                          col.hideOnMobile && "hidden md:table-cell",
                          col.pinned && "sticky left-0 bg-surface",
                          col.className,
                        )}
                      >
                        {col.cell ? col.cell(row) : String((row as Record<string, unknown>)[col.key] ?? "")}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
          {footer && rows.length > 0 && !error && (
            <tfoot className="border-t border-line-soft bg-surface-raised">
              <tr className="h-12">
                {selectable && <td />}
                {footer}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}

/** A cell in the DataTable footer row. */
function DataTableFooterCell({
  align = "left",
  className,
  ...props
}: React.ComponentProps<"td"> & { align?: Align }) {
  return <td className={cn("px-4 text-body font-semibold text-ink", alignClass[align], className)} {...props} />;
}

export { type DataColumn, DataTable, DataTableFooterCell, type DataTableProps, type SortState };
