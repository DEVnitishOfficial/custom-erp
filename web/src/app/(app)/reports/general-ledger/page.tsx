import { Suspense } from "react";

import { PageSkeleton } from "../../app-frame";
import { GeneralLedger } from "./general-ledger";

/**
 * Reports → General ledger. ?account=, ?from=, ?to=, ?party_type= and ?party= open it
 * filtered, from an account or a party in another report.
 */
export default function GeneralLedgerPage() {
  // The query string is read inside Suspense, so the page frame stays static.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GeneralLedger />
    </Suspense>
  );
}
