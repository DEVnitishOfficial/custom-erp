import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { DeliveryNoteLoader } from "./delivery-note-loader";

/** Sales → Delivery → one delivery note, e.g. /sales/delivery/MAT-DN-2026-00001. */
export default function DeliveryNotePage({ params }: PageProps<"/sales/delivery/[name]">) {
  // The URL is read inside Suspense, so the page frame can be prefetched for every link.
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DeliveryName params={params} />
    </Suspense>
  );
}

async function DeliveryName({ params }: { params: PageProps<"/sales/delivery/[name]">["params"] }) {
  const { name } = await params;
  return <DeliveryNoteLoader name={decodeURIComponent(name)} />;
}
