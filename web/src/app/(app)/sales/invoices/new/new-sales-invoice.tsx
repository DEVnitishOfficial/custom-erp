"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, ErrorAlert, Page } from "@/components/brand";
import { useMappedDoc } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../../app-frame";
import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { type SalesInvoiceDoc, SalesInvoiceForm } from "../sales-invoice-form";

/** ERPNext's mappers: what is still to bill, each row linked to its source row. */
const FROM = {
  order: { method: "erpnext.selling.doctype.sales_order.sales_order.make_sales_invoice", path: "/sales/orders" },
  delivery: { method: "erpnext.stock.doctype.delivery_note.delivery_note.make_sales_invoice", path: "/sales/delivery" },
};

export function NewSalesInvoice() {
  const session = useSession();
  const params = useSearchParams();
  const kind = params.get("delivery") ? "delivery" : params.get("order") ? "order" : null;
  const source = kind ? params.get(kind) : null;
  // A POST: wait for the session, which brings the CSRF token Frappe needs.
  const mapped = useMappedDoc<SalesInvoiceDoc>(kind ? FROM[kind].method : "", session ? source : null);

  if (mapped.error && kind) {
    return (
      <Page>
        <ErrorAlert
          error={mapped.error}
          title={`Could not make an invoice from ${source}`}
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

  // Dated today unless the user picks another date (then set_posting_time is set).
  const initial: SalesInvoiceDoc = mapped.data
    ? { ...mapped.data, name: "", posting_date: session.today, set_posting_time: 0 }
    : {
        name: "",
        doctype: "Sales Invoice",
        docstatus: 0,
        customer: null,
        company: session.company ?? "",
        currency: session.currency ?? "INR",
        posting_date: session.today,
        set_posting_time: 0,
        due_date: session.today,
        items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null }],
      };

  return <SalesInvoiceForm key={source ?? "new"} initial={initial} />;
}
