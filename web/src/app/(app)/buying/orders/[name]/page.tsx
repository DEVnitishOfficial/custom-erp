import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { PurchaseOrderLoader } from "./purchase-order-loader";

/** Purchases → Orders → one order, e.g. /buying/orders/PUR-ORD-2026-00001. */
export default function PurchaseOrderPage({ params }: PageProps<"/buying/orders/[name]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrderName params={params} />
    </Suspense>
  );
}

async function OrderName({ params }: { params: PageProps<"/buying/orders/[name]">["params"] }) {
  const { name } = await params;
  return <PurchaseOrderLoader name={decodeURIComponent(name)} />;
}
