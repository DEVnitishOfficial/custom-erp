import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { NewPurchaseReceipt } from "./new-purchase-receipt";

/** Purchases → Goods receipt → New. ?order=PUR-ORD-… receives that order, like Desk's "Create → Purchase Receipt". */
export default function NewPurchaseReceiptPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewPurchaseReceipt />
    </Suspense>
  );
}
