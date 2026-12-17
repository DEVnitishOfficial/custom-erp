import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { PurchaseInvoiceLoader } from "./purchase-invoice-loader";

/** Purchases → Bills → one bill, e.g. /buying/bills/ACC-PINV-2026-00001. */
export default function PurchaseInvoicePage({ params }: PageProps<"/buying/bills/[name]">) {
  // The URL is read inside Suspense, so the page frame can be prefetched for every link.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <BillName params={params} />
    </Suspense>
  );
}

async function BillName({ params }: { params: PageProps<"/buying/bills/[name]">["params"] }) {
  const { name } = await params;
  return <PurchaseInvoiceLoader name={decodeURIComponent(name)} />;
}
