import { redirect } from "next/navigation";

/** Inventory has no overview screen in Lumen: /stock opens Items. */
export default function StockPage() {
  redirect("/stock/items");
}
