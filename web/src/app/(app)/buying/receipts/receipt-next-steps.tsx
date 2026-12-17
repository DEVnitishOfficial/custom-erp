"use client";

import { FileText } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/brand";

import { BILL_ROLES, hasAnyRole } from "../../_transaction/roles";
import { useSession } from "../../app-frame";
import type { PurchaseReceiptDoc } from "./purchase-receipt-form";

/** The buttons for the documents that follow a submitted receipt: the supplier's bill. */
export function ReceiptNextSteps({ receipt }: { receipt: PurchaseReceiptDoc }) {
  const session = useSession();
  // ERPNext bills a submitted receipt until all of it is billed (not when closed).
  const canBill =
    (receipt.status === "To Bill" || receipt.status === "Partly Billed") && hasAnyRole(session, BILL_ROLES);
  return (
    canBill && (
      <Button asChild>
        <Link href={`/buying/bills/new?receipt=${encodeURIComponent(receipt.name)}`}>
          <FileText /> Create bill
        </Link>
      </Button>
    )
  );
}
