"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { type QuotationDoc, QuotationForm } from "../quotation-form";

export function QuotationLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<QuotationDoc> doctype="Quotation" name={name} back={{ href: "/sales/quotations", label: "Quotations" }}>
      {/* A new `modified` (after a save elsewhere, or a reload) starts the form again from ERPNext's copy. */}
      {(quotation) => <QuotationForm key={quotation.modified} initial={quotation} />}
    </DocumentLoader>
  );
}
