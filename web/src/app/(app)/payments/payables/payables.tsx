"use client";

import { useSearchParams } from "next/navigation";

import { Amount, Page, PageHeader, Stat, StatGrid } from "@/components/brand";
import type { Filter } from "@/lib/frappe-docs";
import { fromISODate, toISODate } from "@/lib/format";
import { useDoc, useDocSum } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../app-frame";
import { PaymentCard } from "../_payment/payment-card";
import { PaymentList } from "../_payment/payment-list";
import { PAY } from "../_payment/sides";

/*
 * Payments → Payables (Lumen screen 25): what we owe suppliers, paying them against
 * their bills, and the payments made. Amounts to pay are net of TDS: the TDS stays
 * in the TDS Payable account until it is paid to the government.
 */

/** The ISO date `days` after `iso`. */
function addDays(iso: string, days: number): string {
  const date = fromISODate(iso) ?? new Date();
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export function Payables() {
  const session = useSession();
  const bill = useSearchParams().get("bill");
  const from = useDoc<{ name: string; supplier: string }>("Purchase Invoice", bill ?? undefined);

  const today = session?.today ?? "";
  const open: Filter[] = [
    ["docstatus", "=", 1],
    ["outstanding_amount", ">", 0],
  ];
  const payable = useDocSum("Purchase Invoice", "outstanding_amount", open);
  const dueSoon = useDocSum(
    "Purchase Invoice",
    "outstanding_amount",
    [...open, ["due_date", "<=", today ? addDays(today, 7) : today]],
    Boolean(today),
  );
  // TDS deducted on submitted bills (a return carries it negative). Paying it to the government is not tracked here yet.
  const tds = useDocSum("Purchase Invoice", "taxes_and_charges_deducted", [["docstatus", "=", 1]]);

  if (!session || (bill && !from.data && !from.error)) return <PageSkeleton />;

  return (
    <Page>
      <PageHeader title="Payables" description="What we owe suppliers, and the payments we make" />
      <StatGrid>
        <Stat
          label="Payables"
          value={<Amount value={payable.data ?? 0} />}
          note="All suppliers, net of TDS"
          loading={payable.isLoading}
        />
        <Stat
          label="Due this week"
          value={<Amount value={dueSoon.data ?? 0} />}
          note="Due in 7 days or overdue"
          tone={dueSoon.data ? "warning" : "neutral"}
          loading={dueSoon.isLoading}
        />
        <Stat
          label="TDS held"
          value={<Amount value={tds.data ?? 0} />}
          note="Deducted on bills"
          loading={tds.isLoading}
        />
      </StatGrid>
      <PaymentCard
        key={from.data?.name ?? "blank"}
        side={PAY}
        preset={from.data ? { party: from.data.supplier, invoices: [from.data.name] } : null}
      />
      <PaymentList side={PAY} title="Payments made" />
    </Page>
  );
}
