"use client";

import { ShoppingBag } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { hasAnyRole, PURCHASE_ROLES } from "../../_transaction/roles";
import { type ListTab, TransactionList } from "../../_transaction/transaction-list";
import { useSession } from "../../app-frame";

/* Purchases → Orders (Lumen screen 22): orders placed with suppliers, receipt and billing. */

type OrderRow = DocBase & {
  supplier_name: string;
  transaction_date: string;
  schedule_date: string | null;
  grand_total: number;
  currency: string;
  status: string;
  per_received: number;
  per_billed: number;
};

const FIELDS = [
  "name",
  "supplier_name",
  "transaction_date",
  "schedule_date",
  "grand_total",
  "currency",
  "status",
  "per_received",
  "per_billed",
];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  { value: "receive", label: "To receive", filters: [["status", "in", ["To Receive and Bill", "To Receive"]]] },
  { value: "bill", label: "To bill", filters: [["status", "in", ["To Receive and Bill", "To Bill"]]] },
  { value: "completed", label: "Completed", filters: [["status", "=", "Completed"]] },
  { value: "cancelled", label: "Cancelled", filters: [["status", "=", "Cancelled"]] },
];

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
  { key: "supplier_name", header: "Supplier", sortable: true, cell: (o) => o.supplier_name },
  {
    key: "schedule_date",
    header: "Expected",
    sortable: true,
    hideOnMobile: true,
    cell: (o) => (o.schedule_date ? formatDate(o.schedule_date, "short") : "–"),
  },
  {
    key: "grand_total",
    header: "Value",
    align: "right",
    sortable: true,
    cell: (o) => <Amount value={o.grand_total} currency={o.currency} />,
  },
  {
    key: "progress",
    header: "Received · billed",
    hideOnMobile: true,
    cell: (o) => (
      <Text as="span" variant="small">
        {Math.round(o.per_received ?? 0)}% · {Math.round(o.per_billed ?? 0)}%
      </Text>
    ),
  },
  { key: "status", header: "Status", cell: (o) => <StatusPill status={o.status} /> },
];

export default function PurchaseOrdersPage() {
  const session = useSession();
  return (
    <TransactionList<OrderRow>
      doctype="Purchase Order"
      path="/buying/orders"
      title="Purchase orders"
      description="Orders placed with suppliers"
      plural="purchase orders"
      newLabel="New order"
      emptyText="Place an order with a supplier to receive goods and bills against it."
      icon={<ShoppingBag />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
      partyNameField="supplier_name"
      canCreate={hasAnyRole(session, PURCHASE_ROLES)}
    />
  );
}
