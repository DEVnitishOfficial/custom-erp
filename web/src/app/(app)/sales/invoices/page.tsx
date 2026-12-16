"use client";

import { ReceiptText } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { useSession } from "../../app-frame";
import { hasAnyRole, INVOICE_ROLES } from "../../_transaction/roles";
import { type ListTab, TransactionList } from "../../_transaction/transaction-list";

/* Sales → Invoices (Lumen screen 16): billing, payment and e-invoice status. */

type InvoiceRow = DocBase & {
  customer_name: string;
  posting_date: string;
  due_date: string | null;
  grand_total: number;
  rounded_total: number;
  outstanding_amount: number;
  currency: string;
  status: string;
  einvoice_status: string | null;
};

const FIELDS = [
  "name",
  "customer_name",
  "posting_date",
  "due_date",
  "grand_total",
  "rounded_total",
  "outstanding_amount",
  "currency",
  "status",
  "einvoice_status",
];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  {
    value: "unpaid",
    label: "Unpaid",
    filters: [["status", "in", ["Unpaid", "Partly Paid", "Unpaid and Discounted", "Partly Paid and Discounted"]]],
  },
  { value: "overdue", label: "Overdue", filters: [["status", "in", ["Overdue", "Overdue and Discounted"]]] },
  { value: "paid", label: "Paid", filters: [["status", "=", "Paid"]] },
  { value: "cancelled", label: "Cancelled", filters: [["status", "=", "Cancelled"]] },
];

const dash = (
  <Text as="span" variant="small">
    –
  </Text>
);

const COLUMNS: DataColumn<InvoiceRow>[] = [
  {
    key: "name",
    header: "Invoice",
    sortable: true,
    cell: (i) => (
      <Text as="span" variant="body-strong">
        {i.name}
      </Text>
    ),
  },
  { key: "customer_name", header: "Customer", sortable: true, cell: (i) => i.customer_name },
  {
    key: "posting_date",
    header: "Date",
    sortable: true,
    hideOnMobile: true,
    cell: (i) => formatDate(i.posting_date, "short"),
  },
  {
    key: "due_date",
    header: "Due",
    sortable: true,
    hideOnMobile: true,
    cell: (i) => (i.due_date ? formatDate(i.due_date, "short") : "–"),
  },
  {
    key: "grand_total",
    header: "Amount",
    align: "right",
    sortable: true,
    cell: (i) => <Amount value={i.rounded_total || i.grand_total} currency={i.currency} />,
  },
  {
    key: "outstanding_amount",
    header: "Balance",
    align: "right",
    sortable: true,
    hideOnMobile: true,
    // A draft owes nothing yet; a cancelled invoice owes nothing any more.
    cell: (i) =>
      i.status === "Draft" || i.status === "Cancelled" ? dash : <Amount value={i.outstanding_amount} currency={i.currency} />,
  },
  { key: "status", header: "Payment", cell: (i) => <StatusPill status={i.status} /> },
  {
    key: "einvoice_status",
    header: "E-invoice",
    hideOnMobile: true,
    cell: (i) => (i.einvoice_status ? <StatusPill status={i.einvoice_status} /> : dash),
  },
];

export default function SalesInvoicesPage() {
  const session = useSession();
  return (
    <TransactionList<InvoiceRow>
      doctype="Sales Invoice"
      path="/sales/invoices"
      title="Invoices"
      description="Billing, payment and e-invoice status"
      plural="invoices"
      newLabel="New invoice"
      emptyText="Invoices are usually made from an order or a delivery: open one and choose Create invoice."
      icon={<ReceiptText />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
      canCreate={hasAnyRole(session, INVOICE_ROLES)}
    />
  );
}
