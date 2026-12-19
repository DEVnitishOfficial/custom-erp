import { Suspense } from "react";

import { PageSkeleton } from "../../../app-frame";
import { ItemLoader } from "./item-loader";

/** Inventory → Items → one item, e.g. /stock/items/CHAIR-ERGO. */
export default function ItemPage({ params }: PageProps<"/stock/items/[name]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ItemName params={params} />
    </Suspense>
  );
}

async function ItemName({ params }: { params: PageProps<"/stock/items/[name]">["params"] }) {
  const { name } = await params;
  return <ItemLoader name={decodeURIComponent(name)} />;
}
