"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, ErrorAlert, Page } from "@/components/brand";
import { useMappedDoc } from "@/lib/queries";

import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { PageSkeleton, useSession } from "../../../app-frame";
import { type PurchaseInvoiceDoc, PurchaseInvoiceForm } from "../purchase-invoice-form";

/** ERPNext's mappers: what is still to bill, each row linked to its source row. */
const FROM = {
  order: {
    method: "erpnext.buying.doctype.purchase_order.purchase_order.make_purchase_invoice",
    path: "/buying/orders",
  },
  receipt: {
    method: "erpnext.stock.doctype.purchase_receipt.purchase_receipt.make_purchase_invoice",
    path: "/buying/receipts",
  },
};

export function NewPurchaseInvoice() {
  const session = useSession();
  const params = useSearchParams();
  const kind = params.get("receipt") ? "receipt" : params.get("order") ? "order" : null;
  const source = kind ? params.get(kind) : null;
  // A POST: wait for the session, which brings the CSRF token Frappe needs.
  const mapped = useMappedDoc<PurchaseInvoiceDoc>(kind ? FROM[kind].method : "", session ? source : null);

  if (mapped.error && kind) {
    return (
      <Page>
        <ErrorAlert
          error={mapped.error}
          title={`Could not make a bill from ${source}`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href={`${FROM[kind].path}/${encodeURIComponent(source ?? "")}`}>
                <ArrowLeft /> Back
              </Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!session || (source && !mapped.data)) return <PageSkeleton />;

  // Posted today unless the user picks another date (then set_posting_time is set).
  const initial: PurchaseInvoiceDoc = mapped.data
    ? { ...mapped.data, name: "", posting_date: session.today, set_posting_time: 0 }
    : {
        name: "",
        doctype: "Purchase Invoice",
        docstatus: 0,
        supplier: null,
        company: session.company ?? "",
        currency: session.currency ?? "INR",
        posting_date: session.today,
        set_posting_time: 0,
        bill_date: session.today,
        items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null }],
      };

  return <PurchaseInvoiceForm key={source ?? "new"} initial={initial} />;
}
