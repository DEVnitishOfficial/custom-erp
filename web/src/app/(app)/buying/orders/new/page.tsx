import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { NewPurchaseOrder } from "./new-purchase-order";

/** Purchases → Orders → New order. */
export default function NewPurchaseOrderPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewPurchaseOrder />
    </Suspense>
  );
}
