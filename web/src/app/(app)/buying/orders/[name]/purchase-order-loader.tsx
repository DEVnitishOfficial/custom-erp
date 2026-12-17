"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { PurchaseOrderActions } from "../purchase-order-actions";
import { type PurchaseOrderDoc, PurchaseOrderForm } from "../purchase-order-form";

export function PurchaseOrderLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<PurchaseOrderDoc> doctype="Purchase Order" name={name} back={{ href: "/buying/orders", label: "Orders" }}>
      {(order) => (
        <PurchaseOrderForm key={order.modified} initial={order} nextSteps={(o) => <PurchaseOrderActions order={o} />} />
      )}
    </DocumentLoader>
  );
}
