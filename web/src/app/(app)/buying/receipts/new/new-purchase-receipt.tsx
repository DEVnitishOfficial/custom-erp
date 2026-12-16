"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, ErrorAlert, Page } from "@/components/brand";
import { useMappedDoc } from "@/lib/queries";

import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { PageSkeleton, useSession } from "../../../app-frame";
import { ReceiptNextSteps } from "../receipt-next-steps";
import { type PurchaseReceiptDoc, PurchaseReceiptForm } from "../purchase-receipt-form";

const FROM_ORDER = "erpnext.buying.doctype.purchase_order.purchase_order.make_purchase_receipt";

export function NewPurchaseReceipt() {
  const session = useSession();
  const order = useSearchParams().get("order");
  // ERPNext copies what is still to receive, each row linked to its order row.
  // A POST: wait for the session, which brings the CSRF token Frappe needs.
  const mapped = useMappedDoc<PurchaseReceiptDoc>(FROM_ORDER, session ? order : null);

  if (mapped.error) {
    return (
      <Page>
        <ErrorAlert
          error={mapped.error}
          title={`Could not make a receipt from ${order}`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href={`/buying/orders/${encodeURIComponent(order ?? "")}`}>
                <ArrowLeft /> Back to the order
              </Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!session || (order && !mapped.data)) return <PageSkeleton />;

  const initial: PurchaseReceiptDoc = mapped.data
    ? { ...mapped.data, name: "", posting_date: session.today, set_posting_time: 0 }
    : {
        name: "",
        doctype: "Purchase Receipt",
        docstatus: 0,
        supplier: null,
        company: session.company ?? "",
        currency: session.currency ?? "INR",
        posting_date: session.today,
        set_posting_time: 0,
        items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null, rejected_qty: 0 }],
      };
  return (
    <PurchaseReceiptForm key={order ?? "new"} initial={initial} nextSteps={(r) => <ReceiptNextSteps receipt={r} />} />
  );
}
