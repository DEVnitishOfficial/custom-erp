"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { type SalesInvoiceDoc, SalesInvoiceForm } from "../sales-invoice-form";

export function SalesInvoiceLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<SalesInvoiceDoc> doctype="Sales Invoice" name={name} back={{ href: "/sales/invoices", label: "Invoices" }}>
      {/* A new `modified` (after a save elsewhere, or a reload) starts the form again from ERPNext's copy. */}
      {(invoice) => <SalesInvoiceForm key={invoice.modified} initial={invoice} />}
    </DocumentLoader>
  );
}
