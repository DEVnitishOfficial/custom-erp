import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { PurchaseReceiptLoader } from "./purchase-receipt-loader";

/** Purchases → Goods receipt → one receipt, e.g. /buying/receipts/MAT-PRE-2026-00001. */
export default function PurchaseReceiptPage({ params }: PageProps<"/buying/receipts/[name]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReceiptName params={params} />
    </Suspense>
  );
}

async function ReceiptName({ params }: { params: PageProps<"/buying/receipts/[name]">["params"] }) {
  const { name } = await params;
  return <PurchaseReceiptLoader name={decodeURIComponent(name)} />;
}
