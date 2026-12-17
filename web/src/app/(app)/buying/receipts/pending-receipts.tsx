"use client";

import { PackageCheck } from "lucide-react";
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
 * Submitted purchase orders with goods still to arrive, the earliest expected first.
 * A click opens a new goods receipt for that order.
 */

type PendingOrder = DocBase & {
  supplier_name: string;
  schedule_date: string | null;
  grand_total: number;
  currency: string;
  per_received: number;
};

const SHOWN = 5;

export function PendingReceipts() {
  const router = useRouter();
  const today = useSession()?.today;
  const list = useDocList<PendingOrder>({
    doctype: "Purchase Order",
    fields: ["name", "supplier_name", "schedule_date", "grand_total", "currency", "per_received"],
    filters: [
      ["docstatus", "=", 1],
      ["status", "in", ["To Receive and Bill", "To Receive"]],
    ],
    orderBy: "schedule_date asc",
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
    { key: "supplier_name", header: "Supplier", cell: (o) => o.supplier_name },
    {
      key: "schedule_date",
      header: "Expected",
      cell: (o) => (o.schedule_date ? formatDate(o.schedule_date, "short") : "–"),
    },
    {
      key: "grand_total",
      header: "Value",
      align: "right",
      hideOnMobile: true,
      cell: (o) => <Amount value={o.grand_total} currency={o.currency} />,
    },
    {
      key: "per_received",
      header: "Status",
      cell: (o) =>
        today && o.schedule_date && o.schedule_date < today ? (
          <StatusPill status="Overdue" />
        ) : o.per_received > 0 ? (
          <StatusPill status="Partly Received" />
        ) : (
          <StatusPill status="Pending" />
        ),
    },
  ];

  return (
    <Card>
      <CardHeader
        title="Expected goods"
        description={
          total > SHOWN
            ? `The ${SHOWN} expected first of ${total} orders. Click one to receive it.`
            : "Orders with goods still to arrive. Click one to receive it."
        }
        actions={
          total > SHOWN ? (
            <Button asChild size="sm" variant="secondary">
              <Link href="/buying/orders">All orders</Link>
            </Button>
          ) : undefined
        }
      />
      <CardBody>
        {list.error ? (
          <ErrorAlert error={list.error} title="Could not load the orders to receive" />
        ) : (
          <DataTable
            label="Expected goods"
            columns={columns}
            rows={list.rows}
            loading={list.isFetching}
            onRowClick={(o) => router.push(`/buying/receipts/new?order=${encodeURIComponent(o.name)}`)}
            empty={
              <EmptyState
                icon={<PackageCheck />}
                title="Nothing expected"
                description="Every submitted order is received."
              />
            }
          />
        )}
      </CardBody>
    </Card>
  );
}
