"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { Button, ErrorAlert, Page } from "@/components/brand";
import { useMappedDoc } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../../app-frame";
import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { type SalesOrderDoc, SalesOrderForm } from "../sales-order-form";

const FROM_QUOTATION = "erpnext.selling.doctype.quotation.quotation.make_sales_order";

export function NewSalesOrder() {
  const session = useSession();
  const quotation = useSearchParams().get("quotation");
  // ERPNext copies the customer, items, prices and taxes, and links each row to its quotation row.
  // A POST: wait for the session, which brings the CSRF token Frappe needs.
  const mapped = useMappedDoc<SalesOrderDoc>(FROM_QUOTATION, session ? quotation : null);

  if (mapped.error) {
    return (
      <Page>
        <ErrorAlert
          error={mapped.error}
          title={`Could not make an order from ${quotation}`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href={`/sales/quotations/${encodeURIComponent(quotation ?? "")}`}>
                <ArrowLeft /> Back to the quotation
              </Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!session || (quotation && !mapped.data)) return <PageSkeleton />;

  // Order date and delivery date are not copied (no_copy in ERPNext): today, and the user picks the delivery date.
  const initial: SalesOrderDoc = mapped.data
    ? { ...mapped.data, name: "", transaction_date: session.today, delivery_date: null }
    : {
        name: "",
        doctype: "Sales Order",
        docstatus: 0,
        order_type: "Sales",
        customer: null,
        company: session.company ?? "",
        currency: session.currency ?? "INR",
        transaction_date: session.today,
        delivery_date: null,
        items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null }],
      };

  return <SalesOrderForm key={quotation ?? "new"} initial={initial} />;
}
