"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  Amount,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  EmptyState,
  ErrorAlert,
  Pagination,
  StatusPill,
  Text,
} from "@/components/brand";
import { formatDate } from "@/lib/format";
import { useDocList } from "@/lib/queries";

import type { PaymentEntryDoc } from "./payment-card";
import type { PaymentSide } from "./sides";

type Row = Pick<
  PaymentEntryDoc,
  | "name"
  | "party_name"
  | "posting_date"
  | "mode_of_payment"
  | "reference_no"
  | "paid_amount"
  | "unallocated_amount"
  | "status"
>;

/** The payments of one side, newest first; a click opens the payment. */
export function PaymentList({ side, title }: { side: PaymentSide; title: string }) {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const list = useDocList<Row>({
    doctype: "Payment Entry",
    fields: [
      "name",
      "party_name",
      "posting_date",
      "mode_of_payment",
      "reference_no",
      "paid_amount",
      "unallocated_amount",
      "status",
    ],
    filters: [["payment_type", "=", side.paymentType]],
    orderBy: "creation desc",
    start: (page - 1) * pageSize,
    pageLength: pageSize,
  });

  return (
    <Card>
      <CardHeader title={title} />
      <CardBody className="space-y-4">
        {list.error ? (
          <ErrorAlert error={list.error} title="Could not load payments" />
        ) : (
          <DataTable<Row>
            label={title}
            rows={list.rows}
            loading={list.isFetching}
            onRowClick={(r) => router.push(`/payments/${encodeURIComponent(r.name)}`)}
            columns={[
              {
                key: "name",
                header: "Payment",
                cell: (r) => (
                  <div className="min-w-0">
                    <Text as="div" variant="body-strong">
                      {r.name}
                    </Text>
                    <Text as="div" variant="small" className="truncate">
                      {r.party_name}
                    </Text>
                  </div>
                ),
              },
              { key: "posting_date", header: "Date", cell: (r) => formatDate(r.posting_date, "short") },
              {
                key: "mode",
                header: "Mode",
                hideOnMobile: true,
                cell: (r) => (
                  <div>
                    <div>{r.mode_of_payment ?? "–"}</div>
                    {r.reference_no && <Text variant="small">{r.reference_no}</Text>}
                  </div>
                ),
              },
              { key: "paid_amount", header: "Amount", align: "right", cell: (r) => <Amount value={r.paid_amount} /> },
              {
                key: "unallocated_amount",
                header: "Unallocated",
                align: "right",
                hideOnMobile: true,
                cell: (r) =>
                  r.unallocated_amount ? <Amount value={r.unallocated_amount} /> : <Text variant="small">–</Text>,
              },
              { key: "status", header: "Status", cell: (r) => <StatusPill status={r.status} /> },
            ]}
            empty={<EmptyState title="No payments yet" description={`Payments ${side.words.done} show here.`} />}
          />
        )}
        <Pagination
          page={page}
          pageSize={pageSize}
          total={list.total}
          onPageChange={setPage}
          onPageSizeChange={(s) => {
            setPageSize(s);
            setPage(1);
          }}
        />
      </CardBody>
    </Card>
  );
}
