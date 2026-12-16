import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { SalesInvoiceLoader } from "./sales-invoice-loader";

/** Sales → Invoices → one invoice, e.g. /sales/invoices/ACC-SINV-2026-00001. */
export default function SalesInvoicePage({ params }: PageProps<"/sales/invoices/[name]">) {
  // The URL is read inside Suspense, so the page frame can be prefetched for every link.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <InvoiceName params={params} />
    </Suspense>
  );
}

async function InvoiceName({ params }: { params: PageProps<"/sales/invoices/[name]">["params"] }) {
  const { name } = await params;
  return <SalesInvoiceLoader name={decodeURIComponent(name)} />;
}
