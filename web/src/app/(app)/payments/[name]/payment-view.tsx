"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import {
  Alert,
  Amount,
  Button,
  Card,
  CardBody,
  CardHeader,
  DataTable,
  DescriptionList,
  ErrorAlert,
  Page,
  PageColumns,
  PageHeader,
  StatusPill,
  toast,
} from "@/components/brand";
import { formatDate } from "@/lib/format";
import { useCancelDoc } from "@/lib/queries";

import { useSession } from "../../app-frame";
import { useConfirm } from "../../sales/_transaction/document-actions";
import { hasAnyRole } from "../../sales/_transaction/roles";
import type { PaymentEntryDoc } from "../_payment/payment-card";
import { PAY, PAYMENT_ROLES, RECEIVE } from "../_payment/sides";

/** One payment: who, how much, how, and the invoices it settled. Cancelling reopens them. */
export function PaymentView({ payment }: { payment: PaymentEntryDoc }) {
  const session = useSession();
  const confirm = useConfirm();
  const side = payment.payment_type === "Pay" ? PAY : RECEIVE;
  const cancel = useCancelDoc<PaymentEntryDoc>("Payment Entry", { related: [side.invoiceDoctype] });
  const account = payment.payment_type === "Receive" ? payment.paid_to : payment.paid_from;
  const canCancel = payment.docstatus === 1 && hasAnyRole(session, PAYMENT_ROLES);

  return (
    <Page>
      <PageHeader
        title={payment.name}
        status={<StatusPill status={payment.status} />}
        description={`${payment.payment_type === "Receive" ? "Received from" : "Paid to"} ${payment.party_name ?? payment.party} · ${formatDate(payment.posting_date, "long")}`}
        actions={
          <>
            <Button asChild variant="secondary">
              <Link href={side.path}>
                <ArrowLeft /> {side === PAY ? "Payables" : "Receivables"}
              </Link>
            </Button>
            {canCancel && (
              <Button
                variant="secondary"
                loading={cancel.isPending}
                onClick={() =>
                  confirm.ask({
                    title: `Cancel ${payment.name}?`,
                    description: `Its accounting entries are reversed and the ${side.words.invoices} it settled are open again. This can't be undone.`,
                    action: "Cancel payment",
                    tone: "danger",
                    run: () => cancel.mutate(payment.name, { onSuccess: (p) => toast.success(`${p.name} cancelled`) }),
                  })
                }
              >
                Cancel payment
              </Button>
            )}
          </>
        }
      />
      <ErrorAlert error={cancel.error} title="ERPNext did not accept this" />
      {payment.docstatus === 2 && (
        <Alert tone="neutral" title="This payment is cancelled">
          Its accounting entries are reversed, and the {side.words.invoices} it settled are open again.
        </Alert>
      )}
      <PageColumns
        aside={
          <Card>
            <CardHeader title="Details" />
            <CardBody>
              <DescriptionList
                className="grid-cols-1"
                items={[
                  { label: side.words.party, value: payment.party_name ?? payment.party },
                  { label: "Amount", value: <Amount value={payment.paid_amount} /> },
                  { label: "Mode", value: payment.mode_of_payment ?? "–" },
                  { label: payment.payment_type === "Receive" ? "Into" : "From", value: account },
                  {
                    label: "Reference",
                    value: payment.reference_no
                      ? `${payment.reference_no} · ${formatDate(payment.reference_date, "short")}`
                      : "–",
                  },
                  ...(payment.unallocated_amount
                    ? [{ label: "Unallocated (advance)", value: <Amount value={payment.unallocated_amount} /> }]
                    : []),
                ]}
              />
            </CardBody>
          </Card>
        }
      >
        <Card>
          <CardHeader title="Allocation" description={`The ${side.words.invoices} this payment settles`} />
          <CardBody>
            <DataTable
              label="Allocation"
              rows={payment.references}
              getRowId={(r) => r.name ?? r.reference_name}
              columns={[
                {
                  key: "reference_name",
                  header: side === PAY ? "Bill" : "Invoice",
                  cell: (r) => (
                    <Link
                      href={`${side.invoicePath}/${encodeURIComponent(r.reference_name)}`}
                      className="font-semibold hover:underline"
                    >
                      {r.reference_name}
                    </Link>
                  ),
                },
                { key: "due_date", header: "Due", hideOnMobile: true, cell: (r) => formatDate(r.due_date, "short") },
                {
                  key: "total_amount",
                  header: "Total",
                  align: "right",
                  hideOnMobile: true,
                  cell: (r) => <Amount value={r.total_amount} />,
                },
                {
                  key: "allocated_amount",
                  header: "Allocated",
                  align: "right",
                  cell: (r) => <Amount value={r.allocated_amount} />,
                },
              ]}
            />
          </CardBody>
        </Card>
      </PageColumns>
      {confirm.dialog}
    </Page>
  );
}
