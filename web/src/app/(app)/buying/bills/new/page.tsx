import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { NewPurchaseInvoice } from "./new-purchase-invoice";

/**
 * Purchases → Bills → New bill. ?order=PUR-ORD-… or ?receipt=PR-… starts from that
 * document, like Desk's "Create → Purchase Invoice".
 */
export default function NewPurchaseInvoicePage() {
  // The query string is read inside Suspense, so the page frame stays static.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewPurchaseInvoice />
    </Suspense>
  );
}
