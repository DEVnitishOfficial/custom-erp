import { Suspense } from "react";

import { PageSkeleton } from "../../app-frame";
import { Payables } from "./payables";

/** Payments → Payables. ?bill=ACC-PINV-… starts a payment for that bill ("Pay supplier"). */
export default function PayablesPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Payables />
    </Suspense>
  );
}
