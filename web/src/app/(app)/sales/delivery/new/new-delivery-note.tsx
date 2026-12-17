"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, ErrorAlert, Page } from "@/components/brand";
import { useMappedDoc } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../../app-frame";
import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { type DeliveryNoteDoc, DeliveryNoteForm } from "../delivery-note-form";

const FROM_ORDER = "erpnext.selling.doctype.sales_order.sales_order.make_delivery_note";

export function NewDeliveryNote() {
  const session = useSession();
  const order = useSearchParams().get("order");
  // ERPNext copies what is still to deliver: each row's pending quantity, linked to its order row.
  // A POST: wait for the session, which brings the CSRF token Frappe needs.
  const mapped = useMappedDoc<DeliveryNoteDoc>(FROM_ORDER, session ? order : null);

  if (mapped.error) {
    return (
      <Page>
        <ErrorAlert
          error={mapped.error}
          title={`Could not make a delivery from ${order}`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href={`/sales/orders/${encodeURIComponent(order ?? "")}`}>
                <ArrowLeft /> Back to the order
              </Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!session || (order && !mapped.data)) return <PageSkeleton />;

  // Dispatched today unless the user picks another date (then set_posting_time is set).
  const initial: DeliveryNoteDoc = mapped.data
    ? { ...mapped.data, name: "", posting_date: session.today, set_posting_time: 0 }
    : {
        name: "",
        doctype: "Delivery Note",
        docstatus: 0,
        customer: null,
        company: session.company ?? "",
        currency: session.currency ?? "INR",
        posting_date: session.today,
        set_posting_time: 0,
        items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null }],
      };

  return <DeliveryNoteForm key={order ?? "new"} initial={initial} />;
}
