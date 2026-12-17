import { Suspense } from "react";

import { PageSkeleton } from "../../app-frame";
import { PaymentLoader } from "./payment-loader";

/** Payments → one payment, e.g. /payments/ACC-PAY-2026-00001. */
export default function PaymentPage({ params }: PageProps<"/payments/[name]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PaymentName params={params} />
    </Suspense>
  );
}

async function PaymentName({ params }: { params: PageProps<"/payments/[name]">["params"] }) {
  const { name } = await params;
  return <PaymentLoader name={decodeURIComponent(name)} />;
}
