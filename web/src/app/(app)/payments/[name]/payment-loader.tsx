"use client";

import { DocumentLoader } from "../../sales/_transaction/document-loader";
import type { PaymentEntryDoc } from "../_payment/payment-card";
import { PaymentView } from "./payment-view";

export function PaymentLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<PaymentEntryDoc>
      doctype="Payment Entry"
      name={name}
      back={{ href: "/payments", label: "Payments" }}
    >
      {(payment) => <PaymentView key={payment.modified} payment={payment} />}
    </DocumentLoader>
  );
}
