"use client";

import { PageSkeleton, useSession } from "../../../app-frame";
import { newRowKey } from "../../../_transaction/use-transaction-draft";
import { QuotationForm } from "../quotation-form";

/** Sales → Quotations → New quotation. Date and company come from the server session. */
export default function NewQuotationPage() {
  const session = useSession();
  if (!session) return <PageSkeleton />;

  return (
    <QuotationForm
      initial={{
        name: "",
        doctype: "Quotation",
        docstatus: 0,
        quotation_to: "Customer",
        order_type: "Sales",
        party_name: null,
        company: session.company ?? "",
        currency: session.currency ?? "INR",
        transaction_date: session.today,
        items: [{ __key: newRowKey(), item_code: null, qty: 1, rate: null }],
      }}
    />
  );
}
