import { Suspense } from "react";

import { PageSkeleton } from "../../app-frame";
import { Receivables } from "./receivables";

/** Payments → Receivables. ?invoice=SINV-… starts a payment for that invoice ("Record payment"). */
export default function ReceivablesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Receivables />
    </Suspense>
  );
}
