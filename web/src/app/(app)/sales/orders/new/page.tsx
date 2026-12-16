import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { NewSalesOrder } from "./new-sales-order";

/**
 * Sales → Orders → New order. /sales/orders/new?quotation=SAL-QTN-2026-00001
 * starts from that quotation, like Desk's "Create → Sales Order".
 */
export default function NewSalesOrderPage() {
  // The query string is read inside Suspense, so the page frame stays static.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewSalesOrder />
    </Suspense>
  );
}
