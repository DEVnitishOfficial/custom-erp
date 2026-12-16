"use client";

import { useSearchParams } from "next/navigation";

import { Amount, Page, PageHeader, Stat, StatGrid } from "@/components/brand";
import type { Filter } from "@/lib/frappe-docs";
import { useDoc, useDocSum } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../app-frame";
import { PaymentCard } from "../_payment/payment-card";
import { PaymentList } from "../_payment/payment-list";
import { RECEIVE } from "../_payment/sides";

/*
 * Payments → Receivables (Lumen screen 18): what customers owe, receiving a payment
 * against their invoices, and the payments received. Totals are ERPNext's
 * outstanding amounts on submitted sales invoices.
 */
export function Receivables() {
  const session = useSession();
  const invoice = useSearchParams().get("invoice");
  const from = useDoc<{ name: string; customer: string }>("Sales Invoice", invoice ?? undefined);

  const today = session?.today ?? "";
  const open: Filter[] = [
    ["docstatus", "=", 1],
    ["outstanding_amount", ">", 0],
  ];
  const outstanding = useDocSum("Sales Invoice", "outstanding_amount", open);
  const overdue = useDocSum("Sales Invoice", "outstanding_amount", [...open, ["due_date", "<", today]], Boolean(today));
  const advances = useDocSum("Payment Entry", "unallocated_amount", [
    ["docstatus", "=", 1],
    ["payment_type", "=", "Receive"],
  ]);

  if (!session || (invoice && !from.data && !from.error)) return <PageSkeleton />;

  return (
    <Page>
      <PageHeader title="Receivables" description="What customers owe, and the payments they make" />
      <StatGrid>
        <Stat
          label="Outstanding"
          value={<Amount value={outstanding.data ?? 0} />}
          note="All customers"
          loading={outstanding.isLoading}
        />
        <Stat
          label="Overdue"
          value={<Amount value={overdue.data ?? 0} />}
          note="Past the due date"
          tone={overdue.data ? "danger" : "neutral"}
          loading={overdue.isLoading}
        />
        <Stat
          label="Unallocated"
          value={<Amount value={advances.data ?? 0} />}
          note="Advances"
          loading={advances.isLoading}
        />
      </StatGrid>
      <PaymentCard
        key={from.data?.name ?? "blank"}
        side={RECEIVE}
        preset={from.data ? { party: from.data.customer, invoices: [from.data.name] } : null}
      />
      <PaymentList side={RECEIVE} title="Payments received" />
    </Page>
  );
}
