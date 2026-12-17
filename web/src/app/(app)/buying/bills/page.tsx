"use client";

import { FileText } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { BILL_ROLES, hasAnyRole } from "../../_transaction/roles";
import { type ListTab, TransactionList } from "../../_transaction/transaction-list";
import { useSession } from "../../app-frame";

/* Purchases → Bills: suppliers' invoices, their TDS and what is still to pay. */

type BillRow = DocBase & {
  supplier_name: string;
  bill_no: string | null;
  posting_date: string;
  due_date: string | null;
  grand_total: number;
  rounded_total: number;
  taxes_and_charges_deducted: number;
  outstanding_amount: number;
  currency: string;
  status: string;
};

const FIELDS = [
  "name",
  "supplier_name",
  "bill_no",
  "posting_date",
  "due_date",
  "grand_total",
  "rounded_total",
  "taxes_and_charges_deducted",
  "outstanding_amount",
  "currency",
  "status",
];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  { value: "unpaid", label: "Unpaid", filters: [["status", "in", ["Unpaid", "Partly Paid"]]] },
  { value: "overdue", label: "Overdue", filters: [["status", "=", "Overdue"]] },
  { value: "paid", label: "Paid", filters: [["status", "=", "Paid"]] },
  { value: "cancelled", label: "Cancelled", filters: [["status", "=", "Cancelled"]] },
];

const dash = (
  <Text as="span" variant="small">
    –
  </Text>
);

const COLUMNS: DataColumn<BillRow>[] = [
  {
    key: "name",
    header: "Bill",
    sortable: true,
    cell: (b) => (
      <Text as="span" variant="body-strong">
        {b.name}
      </Text>
    ),
  },
  { key: "supplier_name", header: "Supplier", sortable: true, cell: (b) => b.supplier_name },
  { key: "bill_no", header: "Supplier no.", hideOnMobile: true, cell: (b) => b.bill_no || dash },
  {
    key: "posting_date",
    header: "Date",
    sortable: true,
    hideOnMobile: true,
    cell: (b) => formatDate(b.posting_date, "short"),
  },
  {
    key: "due_date",
    header: "Due",
    sortable: true,
    hideOnMobile: true,
    cell: (b) => (b.due_date ? formatDate(b.due_date, "short") : "–"),
  },
  {
    key: "taxes_and_charges_deducted",
    header: "TDS",
    align: "right",
    hideOnMobile: true,
    cell: (b) =>
      b.taxes_and_charges_deducted ? <Amount value={b.taxes_and_charges_deducted} currency={b.currency} /> : dash,
  },
  {
    key: "grand_total",
    header: "Net payable",
    align: "right",
    sortable: true,
    cell: (b) => <Amount value={b.rounded_total || b.grand_total} currency={b.currency} />,
  },
  {
    key: "outstanding_amount",
    header: "To pay",
    align: "right",
    sortable: true,
    hideOnMobile: true,
    // A draft owes nothing yet; a cancelled bill owes nothing any more.
    cell: (b) =>
      b.status === "Draft" || b.status === "Cancelled" ? (
        dash
      ) : (
        <Amount value={b.outstanding_amount} currency={b.currency} />
      ),
  },
  { key: "status", header: "Status", cell: (b) => <StatusPill status={b.status} /> },
];

export default function BillsPage() {
  const session = useSession();
  return (
    <TransactionList<BillRow>
      doctype="Purchase Invoice"
      path="/buying/bills"
      title="Bills"
      description="Suppliers' invoices, TDS and what is left to pay"
      plural="bills"
      newLabel="New bill"
      emptyText="Bills are usually made from a goods receipt or an order: open one and choose Create bill."
      icon={<FileText />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
      partyNameField="supplier_name"
      canCreate={hasAnyRole(session, BILL_ROLES)}
    />
  );
}
