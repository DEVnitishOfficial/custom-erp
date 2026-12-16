"use client";

import { Plus, Trash2 } from "lucide-react";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Button } from "../primitives/button";
import { Tooltip } from "../primitives/tooltip";

type ItemsCellContext<T> = {
  /** 0-based row position. */
  index: number;
  /** Change some fields of this row. */
  update: (patch: Partial<T>) => void;
  /** An accessible label for the cell's field, e.g. "Qty, row 2". */
  label: string;
  readOnly: boolean;
};

type ItemsColumn<T> = {
  key: string;
  /** Header text; also used in each cell's accessible label. */
  header: string;
  cell: (row: T, ctx: ItemsCellContext<T>) => React.ReactNode;
  align?: "left" | "right";
  /** Width as a Tailwind class, e.g. "w-28" or "min-w-56". */
  width?: string;
  required?: boolean;
};

type ItemsTableProps<T> = {
  /** Name for screen readers, e.g. "Items". */
  label: string;
  columns: ItemsColumn<T>[];
  rows: T[];
  onRowsChange: (rows: T[]) => void;
  /** A new empty row (ERPNext child row defaults). */
  newRow: () => T;
  /** A stable key per row. Saved rows have `name`; give new rows a temporary key. */
  getRowKey: (row: T, index: number) => string;
  readOnly?: boolean;
  addLabel?: string;
  /** Keep at least this many rows (the last one can't be removed). */
  minRows?: number;
  className?: string;
};

/**
 * An editable child table, like the Items table of a Quotation or a Purchase
 * Invoice: numbered rows, a field in each cell, add and remove rows. Each
 * column decides its own field (LinkField for the item, NumberField for qty,
 * CurrencyField for rate...). Amounts and taxes are shown from ERPNext's
 * calculation, not computed here.
 *
 *   <ItemsTable
 *     label="Items"
 *     rows={items} onRowsChange={setItems}
 *     newRow={() => ({ key: crypto.randomUUID(), item_code: null, qty: 1, rate: null })}
 *     getRowKey={(r) => r.name ?? r.key}
 *     columns={[
 *       { key: "item_code", header: "Item", required: true, width: "min-w-56",
 *         cell: (r, c) => <LinkField doctype="Item" aria-label={c.label} value={r.item_code}
 *                                    onValueChange={(v) => c.update({ item_code: v })} /> },
 *       { key: "qty", header: "Qty", align: "right", width: "w-28",
 *         cell: (r, c) => <NumberField aria-label={c.label} value={r.qty} onValueChange={(v) => c.update({ qty: v })} /> },
 *     ]}
 *   />
 */
function ItemsTable<T>({
  label,
  columns,
  rows,
  onRowsChange,
  newRow,
  getRowKey,
  readOnly = false,
  addLabel = "Add row",
  minRows = 0,
  className,
}: ItemsTableProps<T>) {
  const tableRef = React.useRef<HTMLTableElement>(null);
  const canRemove = !readOnly && rows.length > minRows;

  function update(index: number, patch: Partial<T>) {
    onRowsChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function remove(index: number) {
    onRowsChange(rows.filter((_, i) => i !== index));
  }

  function add() {
    onRowsChange([...rows, newRow()]);
    // Move the keyboard to the new row's first field.
    requestAnimationFrame(() => {
      const last = tableRef.current?.querySelector<HTMLElement>(
        "tbody tr:last-child :is(input, button[role=combobox], textarea)",
      );
      last?.focus();
    });
  }

  return (
    <div className={cn("space-y-3", className)}>
      <div className="relative overflow-x-auto rounded-card border border-line-soft bg-surface shadow-card">
        <table ref={tableRef} aria-label={label} className="w-full border-collapse text-body">
          <thead className="bg-surface-raised">
            <tr className="border-b border-line-soft">
              <th scope="col" className="w-10 px-3 text-center text-small font-semibold text-subtle">
                #
              </th>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={cn(
                    "h-11 whitespace-nowrap px-2 text-small font-semibold text-subtle",
                    col.align === "right" ? "text-right" : "text-left",
                    col.width,
                  )}
                >
                  {col.header}
                  {col.required && (
                    <span aria-hidden className="ml-0.5 text-brand-dark">
                      *
                    </span>
                  )}
                </th>
              ))}
              {!readOnly && (
                <th scope="col" className="w-12">
                  <span className="sr-only">Remove</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 2} className="px-4 py-8 text-center text-subtle">
                  No rows yet.
                </td>
              </tr>
            )}
            {rows.map((row, index) => (
              <tr key={getRowKey(row, index)} className="border-b border-line-soft align-top last:border-0">
                <td className="px-3 pt-4.5 text-center text-small text-subtle">{index + 1}</td>
                {columns.map((col) => (
                  <td key={col.key} className={cn("px-2 py-2", col.width)}>
                    {col.cell(row, {
                      index,
                      update: (patch) => update(index, patch),
                      label: `${col.header}, row ${index + 1}`,
                      readOnly,
                    })}
                  </td>
                ))}
                {!readOnly && (
                  <td className="px-2 py-2">
                    <Tooltip content={`Remove row ${index + 1}`}>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Remove row ${index + 1}`}
                        disabled={!canRemove}
                        onClick={() => remove(index)}
                        className="hover:bg-danger-bg hover:text-danger"
                      >
                        <Trash2 />
                      </Button>
                    </Tooltip>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!readOnly && (
        <Button variant="secondary" size="sm" onClick={add}>
          <Plus /> {addLabel}
        </Button>
      )}
    </div>
  );
}

export { type ItemsCellContext, type ItemsColumn, ItemsTable, type ItemsTableProps };
