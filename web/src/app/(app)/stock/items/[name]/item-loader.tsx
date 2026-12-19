"use client";

import { DocumentLoader } from "../../../_transaction/document-loader";
import { type ItemDoc, ItemView } from "./item-view";

export function ItemLoader({ name }: { name: string }) {
  return (
    <DocumentLoader<ItemDoc> doctype="Item" name={name} back={{ href: "/stock/items", label: "Items" }}>
      {(item) => <ItemView key={item.modified} item={item} />}
    </DocumentLoader>
  );
}
