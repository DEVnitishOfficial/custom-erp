"use client";

import { ShoppingCart } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { type ListTab, TransactionList } from "../../_transaction/transaction-list";

/*
 * Sales → Orders (Lumen screen 14): delivery and billing at a glance. A draft,
 * cancelled, on-hold or closed order shows that status in the Delivery column.
 */

type OrderRow = DocBase & {
  customer_name: string;
  transaction_date: string;
  delivery_date: string | null;
  grand_total: number;
  currency: string;
  status: string;
  docstatus: number;
  delivery_status: string | null;
  billing_status: string | null;
};

const FIELDS = [
  "name",
  "customer_name",
  "transaction_date",
  "delivery_date",
  "grand_total",
  "currency",
  "status",
  "docstatus",
  "delivery_status",
  "billing_status",
];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  { value: "deliver", label: "To deliver", filters: [["status", "in", ["To Deliver and Bill", "To Deliver"]]] },
  { value: "bill", label: "To bill", filters: [["status", "in", ["To Deliver and Bill", "To Bill"]]] },
  { value: "completed", label: "Completed", filters: [["status", "=", "Completed"]] },
  { value: "hold", label: "On hold", filters: [["status", "=", "On Hold"]] },
];

/** Orders that are not moving: draft, cancelled, on hold, closed. Their status shows instead of delivery. */
const stopped = (o: OrderRow) => o.docstatus !== 1 || o.status === "On Hold" || o.status === "Closed";

const dash = (
  <Text as="span" variant="small">
    –
  </Text>
);

const COLUMNS: DataColumn<OrderRow>[] = [
  {
    key: "name",
    header: "Order",
    sortable: true,
    cell: (o) => (
      <Text as="span" variant="body-strong">
        {o.name}
      </Text>
    ),
  },
  { key: "customer_name", header: "Customer", sortable: true, cell: (o) => o.customer_name },
  {
    key: "transaction_date",
    header: "Date",
    sortable: true,
    hideOnMobile: true,
    cell: (o) => formatDate(o.transaction_date, "short"),
  },
  {
    key: "delivery_date",
    header: "Deliver by",
    sortable: true,
    hideOnMobile: true,
    cell: (o) => (o.delivery_date ? formatDate(o.delivery_date, "short") : "–"),
  },
  {
    key: "grand_total",
    header: "Value",
    align: "right",
    sortable: true,
    cell: (o) => <Amount value={o.grand_total} currency={o.currency} />,
  },
  // Lumen shows delivery and billing, not ERPNext's combined status ("To Deliver and Bill").
  {
    key: "delivery_status",
    header: "Delivery",
    cell: (o) =>
      stopped(o) ? (
        <StatusPill status={o.status} />
      ) : o.delivery_status && o.delivery_status !== "Not Applicable" ? (
        <StatusPill status={o.delivery_status} />
      ) : (
        dash
      ),
  },
  {
    key: "billing_status",
    header: "Billing",
    hideOnMobile: true,
    cell: (o) => (!stopped(o) && o.billing_status ? <StatusPill status={o.billing_status} /> : dash),
  },
];

export default function SalesOrdersPage() {
  return (
    <TransactionList<OrderRow>
      doctype="Sales Order"
      path="/sales/orders"
      title="Sales orders"
      description="Confirmed orders, their delivery and billing"
      plural="orders"
      newLabel="New order"
      emptyText="Make an order from an open quotation, or start a new one."
      icon={<ShoppingCart />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
    />
  );
}
