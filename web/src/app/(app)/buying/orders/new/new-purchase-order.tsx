"use client";

import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { PageSkeleton, useSession } from "../../../app-frame";
import { PurchaseOrderActions } from "../purchase-order-actions";
import { type PurchaseOrderDoc, PurchaseOrderForm } from "../purchase-order-form";

export function NewPurchaseOrder() {
  const session = useSession();
  if (!session) return <PageSkeleton />;

  const initial: PurchaseOrderDoc = {
    name: "",
    doctype: "Purchase Order",
    docstatus: 0,
    supplier: null,
    company: session.company ?? "",
    currency: session.currency ?? "INR",
    transaction_date: session.today,
    schedule_date: null,
    items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null }],
  };
  return <PurchaseOrderForm initial={initial} nextSteps={(o) => <PurchaseOrderActions order={o} />} />;
}
