import { Suspense } from "react";

import { PageSkeleton } from "../../app-frame";
import { StockLedger } from "./stock-ledger";

/**
 * Inventory → Stock ledger. /stock/ledger?item=CHAIR-ERGO or ?warehouse=Stores%20-%20TD
 * opens it filtered, from an item's page or a warehouse card.
 */
export default function StockLedgerPage() {
  // The query string is read inside Suspense, so the page frame stays static.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StockLedger />
    </Suspense>
  );
}
