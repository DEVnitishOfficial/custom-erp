"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { ReceiptNextSteps } from "../receipt-next-steps";
import { type PurchaseReceiptDoc, PurchaseReceiptForm } from "../purchase-receipt-form";

export function PurchaseReceiptLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<PurchaseReceiptDoc>
      doctype="Purchase Receipt"
      name={name}
      back={{ href: "/buying/receipts", label: "Goods receipt" }}
    >
      {(receipt) => (
        <PurchaseReceiptForm
          key={receipt.modified}
          initial={receipt}
          nextSteps={(r) => <ReceiptNextSteps receipt={r} />}
        />
      )}
    </DocumentLoader>
  );
}
