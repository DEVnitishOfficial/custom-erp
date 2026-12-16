import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { SalesOrderLoader } from "./sales-order-loader";

/** Sales → Orders → one order, e.g. /sales/orders/SAL-ORD-2026-00001. */
export default function SalesOrderPage({ params }: PageProps<"/sales/orders/[name]">) {
  // The URL is read inside Suspense, so the page frame can be prefetched for every link.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrderName params={params} />
    </Suspense>
  );
}

async function OrderName({ params }: { params: PageProps<"/sales/orders/[name]">["params"] }) {
  const { name } = await params;
  return <SalesOrderLoader name={decodeURIComponent(name)} />;
}
