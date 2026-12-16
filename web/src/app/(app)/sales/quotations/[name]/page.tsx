import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { QuotationLoader } from "./quotation-loader";

/** Sales → Quotations → one quotation, e.g. /sales/quotations/SAL-QTN-2026-00001. */
export default function QuotationPage({ params }: PageProps<"/sales/quotations/[name]">) {
  // The URL is read inside Suspense, so the page frame can be prefetched for every link.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <QuotationName params={params} />
    </Suspense>
  );
}

async function QuotationName({ params }: { params: PageProps<"/sales/quotations/[name]">["params"] }) {
  const { name } = await params;
  return <QuotationLoader name={decodeURIComponent(name)} />;
}
