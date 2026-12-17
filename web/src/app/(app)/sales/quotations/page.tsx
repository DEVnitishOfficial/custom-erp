"use client";

import { FileText } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { type ListTab, TransactionList } from "../../_transaction/transaction-list";

/* Sales → Quotations (Lumen screen 12). */

type QuotationRow = DocBase & {
  customer_name: string;
  transaction_date: string;
  valid_till: string | null;
  grand_total: number;
  currency: string;
  status: string;
};

const FIELDS = ["name", "customer_name", "transaction_date", "valid_till", "grand_total", "currency", "status"];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  { value: "open", label: "Open", filters: [["status", "in", ["Open", "Replied"]]] },
  { value: "ordered", label: "Ordered", filters: [["status", "in", ["Ordered", "Partially Ordered"]]] },
  { value: "lost", label: "Lost", filters: [["status", "=", "Lost"]] },
  { value: "expired", label: "Expired", filters: [["status", "=", "Expired"]] },
];

const COLUMNS: DataColumn<QuotationRow>[] = [
  {
    key: "name",
    header: "Number",
    sortable: true,
    cell: (q) => (
      <Text as="span" variant="body-strong">
        {q.name}
      </Text>
    ),
  },
  { key: "customer_name", header: "Customer", sortable: true, cell: (q) => q.customer_name },
  {
    key: "transaction_date",
    header: "Date",
    sortable: true,
    hideOnMobile: true,
    cell: (q) => formatDate(q.transaction_date, "short"),
  },
  {
    key: "valid_till",
    header: "Valid till",
    sortable: true,
    hideOnMobile: true,
    cell: (q) => (q.valid_till ? formatDate(q.valid_till, "short") : "–"),
  },
  {
    key: "grand_total",
    header: "Total",
    align: "right",
    sortable: true,
    cell: (q) => <Amount value={q.grand_total} currency={q.currency} />,
  },
  { key: "status", header: "Status", cell: (q) => <StatusPill status={q.status} /> },
];

export default function QuotationsPage() {
  return (
    <TransactionList<QuotationRow>
      doctype="Quotation"
      path="/sales/quotations"
      title="Quotations"
      description="Offers sent to customers"
      plural="quotations"
      newLabel="New quotation"
      emptyText="Make your first quotation: pick a customer and items, ERPNext adds the GST."
      icon={<FileText />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
    />
  );
}
