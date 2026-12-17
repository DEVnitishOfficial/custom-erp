"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { type SalesOrderDoc, SalesOrderForm } from "../sales-order-form";

export function SalesOrderLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<SalesOrderDoc> doctype="Sales Order" name={name} back={{ href: "/sales/orders", label: "Orders" }}>
      {/* A new `modified` (after a save elsewhere, or a reload) starts the form again from ERPNext's copy. */}
      {(order) => <SalesOrderForm key={order.modified} initial={order} />}
    </DocumentLoader>
  );
}
