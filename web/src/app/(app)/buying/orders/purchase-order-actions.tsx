"use client";

import type { PurchaseOrderDoc } from "./purchase-order-form";

/**
 * The buttons for the documents that follow a submitted order. Goods receipt and
 * bills come in the next steps; until then a submitted order has none.
 */
export function PurchaseOrderActions({ order }: { order: PurchaseOrderDoc }) {
  void order;
  return null;
}
