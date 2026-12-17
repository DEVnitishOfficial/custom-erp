"use client";

import { PackageCheck } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/brand";

import { hasAnyRole, RECEIPT_ROLES } from "../../_transaction/roles";
import { useSession } from "../../app-frame";
import type { PurchaseOrderDoc } from "./purchase-order-form";

/** The buttons for the documents that follow a submitted order: receive the goods (and bill them, next step). */
export function PurchaseOrderActions({ order }: { order: PurchaseOrderDoc }) {
  const session = useSession();
  // ERPNext receives only submitted orders with goods still to come (not on hold or closed).
  const canReceive =
    (order.status === "To Receive and Bill" || order.status === "To Receive") && hasAnyRole(session, RECEIPT_ROLES);
  return (
    canReceive && (
      <Button asChild>
        <Link href={`/buying/receipts/new?order=${encodeURIComponent(order.name)}`}>
          <PackageCheck /> Receive goods
        </Link>
      </Button>
    )
  );
}
