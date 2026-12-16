import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { NewSalesInvoice } from "./new-sales-invoice";

/**
 * Sales → Invoices → New invoice. ?order=SAL-ORD-… or ?delivery=DN-… starts
 * from that document, like Desk's "Create → Sales Invoice".
 */
export default function NewSalesInvoicePage() {
  // The query string is read inside Suspense, so the page frame stays static.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewSalesInvoice />
    </Suspense>
  );
}
