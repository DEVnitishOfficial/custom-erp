"use client";

import { PackageCheck } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { hasAnyRole, RECEIPT_ROLES } from "../../_transaction/roles";
import { type ListTab, TransactionList } from "../../_transaction/transaction-list";
import { useSession } from "../../app-frame";
import { PendingReceipts } from "./pending-receipts";

/* Purchases → Goods receipt (Lumen screen 23): orders with goods to arrive, then the receipts. */

type ReceiptRow = DocBase & {
  supplier_name: string;
  posting_date: string;
  supplier_delivery_note: string | null;
  grand_total: number;
  currency: string;
  status: string;
};

const FIELDS = ["name", "supplier_name", "posting_date", "supplier_delivery_note", "grand_total", "currency", "status"];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  { value: "bill", label: "To bill", filters: [["status", "in", ["To Bill", "Partly Billed"]]] },
  { value: "completed", label: "Completed", filters: [["status", "=", "Completed"]] },
  { value: "cancelled", label: "Cancelled", filters: [["status", "=", "Cancelled"]] },
];

const COLUMNS: DataColumn<ReceiptRow>[] = [
  {
    key: "name",
    header: "Receipt",
    sortable: true,
    cell: (r) => (
      <Text as="span" variant="body-strong">
        {r.name}
      </Text>
    ),
  },
  { key: "supplier_name", header: "Supplier", sortable: true, cell: (r) => r.supplier_name },
  {
    key: "posting_date",
    header: "Received",
    sortable: true,
    hideOnMobile: true,
    cell: (r) => formatDate(r.posting_date, "short"),
  },
  {
    key: "supplier_delivery_note",
    header: "Challan",
    hideOnMobile: true,
    cell: (r) => r.supplier_delivery_note || <Text variant="small">–</Text>,
  },
  {
    key: "grand_total",
    header: "Value",
    align: "right",
    sortable: true,
    cell: (r) => <Amount value={r.grand_total} currency={r.currency} />,
  },
  { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
];

export default function ReceiptsPage() {
  const session = useSession();
  return (
    <TransactionList<ReceiptRow>
      doctype="Purchase Receipt"
      path="/buying/receipts"
      title="Goods receipt"
      description="Goods received from suppliers"
      plural="receipts"
      newLabel="New receipt"
      emptyText="Receipts are usually made from an order: pick one under Expected goods."
      icon={<PackageCheck />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
      above={<PendingReceipts />}
      partyNameField="supplier_name"
      canCreate={hasAnyRole(session, RECEIPT_ROLES)}
    />
  );
}
