"use client";

import { Truck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Amount,
  Button,
  Card,
  CardBody,
  CardHeader,
  type DataColumn,
  DataTable,
  EmptyState,
  ErrorAlert,
  StatusPill,
  Text,
} from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { formatDate } from "@/lib/format";
import { useDocList } from "@/lib/queries";

import { useSession } from "../../app-frame";

/*
 * Lumen's "Pending deliveries": submitted orders with goods still to deliver,
 * the most urgent first. A click opens a new delivery for that order.
 */

type PendingOrder = DocBase & {
  customer_name: string;
  delivery_date: string | null;
  grand_total: number;
  currency: string;
  per_delivered: number;
};

const SHOWN = 5;

export function PendingDeliveries() {
  const router = useRouter();
  const today = useSession()?.today;
  const list = useDocList<PendingOrder>({
    doctype: "Sales Order",
    fields: ["name", "customer_name", "delivery_date", "grand_total", "currency", "per_delivered"],
    filters: [
      ["docstatus", "=", 1],
      ["status", "in", ["To Deliver and Bill", "To Deliver"]],
    ],
    orderBy: "delivery_date asc",
    start: 0,
    pageLength: SHOWN,
  });

  const total = list.total ?? 0;

  const columns: DataColumn<PendingOrder>[] = [
    {
      key: "name",
      header: "Order",
      cell: (o) => (
        <Text as="span" variant="body-strong">
          {o.name}
        </Text>
      ),
    },
    { key: "customer_name", header: "Customer", cell: (o) => o.customer_name },
    {
      key: "delivery_date",
      header: "Due",
      cell: (o) => (o.delivery_date ? formatDate(o.delivery_date, "short") : "–"),
    },
    {
      key: "grand_total",
      header: "Value",
      align: "right",
      hideOnMobile: true,
      cell: (o) => <Amount value={o.grand_total} currency={o.currency} />,
    },
    {
      key: "per_delivered",
      header: "Status",
      cell: (o) =>
        today && o.delivery_date && o.delivery_date < today ? (
          <StatusPill status="Overdue" />
        ) : o.per_delivered > 0 ? (
          <StatusPill status="Partly Delivered" />
        ) : (
          <StatusPill status="Pending" />
        ),
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Pending deliveries"
        description={
          total > SHOWN
            ? `The ${SHOWN} due first of ${total} orders. Click one to deliver it.`
            : "Orders with goods still to deliver. Click one to deliver it."
        }
        actions={
          total > SHOWN ? (
            <Button asChild size="sm" variant="secondary">
              <Link href="/sales/orders">All orders</Link>
            </Button>
          ) : undefined
        }
      />
      <CardBody>
        {list.error ? (
          <ErrorAlert error={list.error} title="Could not load the orders to deliver" />
        ) : (
          <DataTable
            label="Pending deliveries"
            columns={columns}
            rows={list.rows}
            loading={list.isFetching}
            onRowClick={(o) => router.push(`/sales/delivery/new?order=${encodeURIComponent(o.name)}`)}
            empty={<EmptyState icon={<Truck />} title="Nothing to deliver" description="Every submitted order is delivered." />}
          />
        )}
      </CardBody>
    </Card>
  );
}
