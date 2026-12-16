"use client";

import { FileText, PackageCheck } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/brand";

import { BILL_ROLES, hasAnyRole, RECEIPT_ROLES } from "../../_transaction/roles";
import { useSession } from "../../app-frame";
import type { PurchaseOrderDoc } from "./purchase-order-form";

/**
 * The buttons for the documents that follow a submitted order: receive the goods, and
 * bill it. Goods are usually billed from their receipt; billing from the order suits
 * services, which have no receipt.
 */
export function PurchaseOrderActions({ order }: { order: PurchaseOrderDoc }) {
  const session = useSession();
  // ERPNext receives and bills only submitted orders with something left (not on hold or closed).
  const canReceive =
    (order.status === "To Receive and Bill" || order.status === "To Receive") && hasAnyRole(session, RECEIPT_ROLES);
  const canBill =
    (order.status === "To Receive and Bill" || order.status === "To Bill") && hasAnyRole(session, BILL_ROLES);
  return (
    <>
      {canBill && (
        <Button asChild variant={canReceive ? "secondary" : "primary"}>
          <Link href={`/buying/bills/new?order=${encodeURIComponent(order.name)}`}>
            <FileText /> Create bill
          </Link>
        </Button>
      )}
      {canReceive && (
        <Button asChild>
          <Link href={`/buying/receipts/new?order=${encodeURIComponent(order.name)}`}>
            <PackageCheck /> Receive goods
          </Link>
        </Button>
      )}
    </>
  );
}
