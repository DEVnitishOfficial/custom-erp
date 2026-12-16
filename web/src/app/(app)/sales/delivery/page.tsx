"use client";

import { Truck } from "lucide-react";

import { Amount, type DataColumn, StatusPill, Text } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";

import { type ListTab, TransactionList } from "../../_transaction/transaction-list";
import { PendingDeliveries } from "./pending-deliveries";

/* Sales → Delivery (Lumen screen 15): orders waiting for delivery, then the delivery notes. */

type DeliveryRow = DocBase & {
  customer_name: string;
  posting_date: string;
  grand_total: number;
  currency: string;
  status: string;
};

const FIELDS = ["name", "customer_name", "posting_date", "grand_total", "currency", "status"];

const TABS: ListTab[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  { value: "bill", label: "To bill", filters: [["status", "in", ["To Bill", "Partially Billed"]]] },
  { value: "completed", label: "Completed", filters: [["status", "=", "Completed"]] },
  { value: "cancelled", label: "Cancelled", filters: [["status", "=", "Cancelled"]] },
];

const COLUMNS: DataColumn<DeliveryRow>[] = [
  {
    key: "name",
    header: "Delivery note",
    sortable: true,
    cell: (d) => (
      <Text as="span" variant="body-strong">
        {d.name}
      </Text>
    ),
  },
  { key: "customer_name", header: "Customer", sortable: true, cell: (d) => d.customer_name },
  {
    key: "posting_date",
    header: "Dispatched",
    sortable: true,
    hideOnMobile: true,
    cell: (d) => formatDate(d.posting_date, "short"),
  },
  {
    key: "grand_total",
    header: "Value",
    align: "right",
    sortable: true,
    cell: (d) => <Amount value={d.grand_total} currency={d.currency} />,
  },
  { key: "status", header: "Status", cell: (d) => <StatusPill status={d.status} /> },
];

export default function DeliveryPage() {
  return (
    <TransactionList<DeliveryRow>
      doctype="Delivery Note"
      path="/sales/delivery"
      title="Delivery"
      description="Goods dispatched to customers"
      plural="delivery notes"
      newLabel="New delivery"
      emptyText="Deliveries are usually made from an order: pick one under Pending deliveries."
      icon={<Truck />}
      fields={FIELDS}
      tabs={TABS}
      columns={COLUMNS}
      above={<PendingDeliveries />}
    />
  );
}
