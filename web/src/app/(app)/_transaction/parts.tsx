"use client";

import type { ReactNode } from "react";

import {
  Amount,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CurrencyField,
  DescriptionList,
  ErrorAlert,
  ItemsTable,
  LinkField,
  NumberField,
  Text,
  TotalsPanel,
  type TotalsRow,
} from "@/components/brand";
import { cn } from "@/lib/cn";

import { newRowKey, type TransactionDoc, type TransactionItem } from "./use-transaction-draft";

/* ── Items ──────────────────────────────────────────────────────────────── */

export const SALES_ITEMS = { is_sales_item: 1, disabled: 0 };
export const PURCHASE_ITEMS = { is_purchase_item: 1, disabled: 0 };

/**
 * The Items table of a sales or buying document. Picking an item or changing the qty asks
 * ERPNext to recalculate; picking a new item clears the row, so ERPNext fills its
 * name, UOM, price and GST rate again. Amounts are ERPNext's.
 */
export function TransactionItems({
  doc,
  readOnly,
  onRowsChange,
  showStock = false,
  itemFilters = SALES_ITEMS,
}: {
  doc: TransactionDoc;
  readOnly: boolean;
  onRowsChange: (rows: TransactionItem[]) => void;
  /** Delivery: "In stock 48" under the quantity (ERPNext's actual_qty in the row's warehouse). */
  showStock?: boolean;
  /** Which items can be picked: SALES_ITEMS (default) or PURCHASE_ITEMS. */
  itemFilters?: Record<string, unknown>;
}) {
  return (
    <ItemsTable<TransactionItem>
      label="Items"
      rows={doc.items}
      onRowsChange={onRowsChange}
      readOnly={readOnly}
      minRows={1}
      addLabel="Add line"
      newRow={() => ({
        __key: newRowKey(),
        item_code: null,
        qty: 1,
        rate: null,
      })}
      getRowKey={(r) => r.__key}
      columns={[
        {
          key: "item_code",
          header: "Item",
          required: true,
          // Takes the space left over and cuts long names, never less than 11rem.
          width: "w-full min-w-44 max-w-0",
          cell: (r, c) =>
            c.readOnly ? (
              <ItemLabel row={r} />
            ) : (
              <div className="space-y-1">
                <LinkField
                  doctype="Item"
                  filters={itemFilters}
                  aria-label={c.label}
                  value={r.item_code}
                  valueLabel={r.item_name ? `${r.item_name} (${r.item_code})` : undefined}
                  onValueChange={(v) =>
                    // A new item: keep only the qty; ERPNext fills the rest.
                    c.update({
                      item_code: v,
                      qty: r.qty ?? 1,
                      rate: null,
                      item_name: undefined,
                      amount: undefined,
                      price_list_rate: undefined,
                      item_tax_template: undefined,
                      uom: undefined,
                    } as Partial<TransactionItem>)
                  }
                  placeholder="Select item"
                />
                {r.item_tax_template && <Text variant="small">{taxLabel(r.item_tax_template)}</Text>}
              </div>
            ),
        },
        {
          key: "qty",
          header: "Qty",
          align: "right",
          width: "min-w-28",
          cell: (r, c) => (
            <div className="space-y-1">
              {c.readOnly ? (
                <span>
                  {r.qty} {r.uom}
                </span>
              ) : (
                <NumberField
                  aria-label={c.label}
                  value={r.qty}
                  onValueChange={(v) => c.update({ qty: v })}
                  min={0}
                  unit={r.uom}
                />
              )}
              {showStock && !c.readOnly && <StockNote row={r} />}
            </div>
          ),
        },
        {
          key: "rate",
          header: "Rate",
          align: "right",
          width: "min-w-32",
          cell: (r, c) =>
            c.readOnly ? (
              <Amount value={r.rate} currency={doc.currency} />
            ) : (
              <CurrencyField
                aria-label={c.label}
                currency={doc.currency ?? "INR"}
                value={r.rate}
                onValueChange={(v) => c.update({ rate: v })}
                min={0}
              />
            ),
        },
        {
          key: "amount",
          header: "Amount",
          align: "right",
          width: "w-36",
          cell: (r) => <Amount value={r.item_code ? (r.amount ?? null) : null} currency={doc.currency} />,
        },
      ]}
    />
  );
}

/** Stock in the row's warehouse; red when the row asks for more. Services (actual_qty null) show nothing. */
function StockNote({ row }: { row: TransactionItem }) {
  const stock = row.actual_qty;
  if (typeof stock !== "number" || !row.item_code) return null;
  const short = (row.qty ?? 0) > stock;
  return (
    <Text variant="small" className={cn("text-right", short && "font-semibold text-danger")}>
      {short ? `Only ${stock} in stock` : `In stock ${stock}`}
    </Text>
  );
}

export function ItemLabel({ row }: { row: TransactionItem }) {
  return (
    <div className="min-w-0">
      <Text as="div" variant="body-strong" className="truncate">
        {row.item_name ?? row.item_code}
      </Text>
      <Text as="div" variant="small">
        {row.item_code}
        {row.item_tax_template ? ` · ${taxLabel(row.item_tax_template)}` : ""}
      </Text>
    </div>
  );
}

/** "GST 18% - TS" → "GST 18%" (the company suffix means nothing to the user). */
function taxLabel(template: string): string {
  return template.replace(/\s-\s[^-]+$/, "");
}

/* ── Summary ────────────────────────────────────────────────────────────── */

/** Subtotal, each tax row, rounding, total, in words: as ERPNext calculated them. */
export function totalsRows(doc: TransactionDoc, subtotalLabel = "Subtotal"): TotalsRow[] {
  return [
    { label: subtotalLabel, value: doc.net_total ?? 0 },
    ...(doc.taxes ?? []).map((t) => ({
      label: `${t.description ?? t.account_head}${t.rate ? ` ${t.rate}%` : ""}`,
      value: (t.add_deduct_tax === "Deduct" ? -1 : 1) * (t.tax_amount ?? 0),
      muted: true,
    })),
    ...(doc.rounding_adjustment ? [{ label: "Rounding", value: doc.rounding_adjustment, muted: true }] : []),
    {
      label: "Total",
      value: doc.rounded_total || doc.grand_total || 0,
      emphasis: true,
    },
    ...(doc.in_words ? [{ label: "In words", text: doc.in_words, muted: true }] : []),
  ];
}

export function TransactionSummary({
  doc,
  preparing,
  prepareError,
  actions,
  note,
  rows = totalsRows(doc),
}: {
  doc: TransactionDoc;
  preparing: boolean;
  prepareError: unknown;
  actions?: ReactNode;
  note?: ReactNode;
  /** Other lines than the default subtotal, taxes and total (a purchase bill shows TDS apart). */
  rows?: TotalsRow[];
}) {

  return (
    <Card>
      <CardHeader title="Summary" description={preparing ? "Recalculating…" : "Calculated by ERPNext"} />
      <CardBody className="space-y-3">
        <ErrorAlert error={prepareError} title="Could not recalculate" />
        <TotalsPanel rows={rows} currency={doc.currency ?? "INR"} loading={preparing} className="sm:max-w-none" />
        {note}
      </CardBody>
      {actions && <CardFooter className="justify-stretch [&>*]:flex-1">{actions}</CardFooter>}
    </Card>
  );
}

/* ── Party card ─────────────────────────────────────────────────────────── */

/**
 * Who the document is for (customer) or from (supplier), and the GST details ERPNext
 * and India Compliance picked. A supplier's GSTIN is `supplier_gstin`; a customer's,
 * the billing address's.
 */
export function PartyCard({
  doc,
  name,
  kind = "customer",
}: {
  doc: TransactionDoc;
  name: string | null | undefined;
  kind?: "customer" | "supplier";
}) {
  if (!name) return null;
  const address = typeof doc.address_display === "string" ? htmlToLines(doc.address_display) : null;
  const supplier = kind === "supplier";
  const title = (supplier ? doc.supplier_name : doc.customer_name) as string | undefined;
  const gstin = (supplier ? doc.supplier_gstin : doc.billing_address_gstin) as string | null | undefined;
  return (
    <Card>
      <CardHeader title={title ?? name} description={supplier ? "Supplier" : "Customer"} />
      <CardBody>
        <DescriptionList
          className="grid-cols-1"
          items={[
            ...(address
              ? [
                  {
                    label: supplier ? "Address" : "Billing address",
                    value: <span className="whitespace-pre-line font-normal">{address}</span>,
                  },
                ]
              : []),
            {
              label: "GSTIN",
              value: gstin || "Unregistered",
            },
            { label: "Place of supply", value: doc.place_of_supply || "–" },
          ]}
        />
      </CardBody>
    </Card>
  );
}

/**
 * ERPNext's address_display is HTML with <br>: keep the lines as text. Its
 * "GSTIN: …" line is dropped, as the card shows the GSTIN on its own row.
 */
export function htmlToLines(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^GSTIN\s*:/i.test(l))
    .join("\n");
}
