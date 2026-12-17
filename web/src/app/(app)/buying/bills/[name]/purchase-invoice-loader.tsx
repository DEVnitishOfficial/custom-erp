"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { type PurchaseInvoiceDoc, PurchaseInvoiceForm } from "../purchase-invoice-form";

export function PurchaseInvoiceLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<PurchaseInvoiceDoc>
      doctype="Purchase Invoice"
      name={name}
      back={{ href: "/buying/bills", label: "Bills" }}
    >
      {/* A new `modified` (after a save elsewhere, or a reload) starts the form again from ERPNext's copy. */}
      {(bill) => <PurchaseInvoiceForm key={bill.modified} initial={bill} />}
    </DocumentLoader>
  );
}
