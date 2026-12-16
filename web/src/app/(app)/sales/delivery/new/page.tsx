import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { NewDeliveryNote } from "./new-delivery-note";

/**
 * Sales → Delivery → New delivery. /sales/delivery/new?order=SAL-ORD-2026-00001
 * starts from that order, like Desk's "Create → Delivery Note".
 */
export default function NewDeliveryNotePage() {
  // The query string is read inside Suspense, so the page frame stays static.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewDeliveryNote />
    </Suspense>
  );
}
