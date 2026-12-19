import type { Tone } from "@/components/brand";
import type { AppSession } from "@/lib/frappe";

import { BILL_ROLES, hasAnyRole, INVOICE_ROLES } from "../../_transaction/roles";

/*
 * Shared by the inventory screens (D31). Every quantity comes from ERPNext:
 * Bin for stock per item and warehouse, the Stock Ledger report for movements.
 * Nothing here adds up stock; it only labels what ERPNext returned.
 */

/** The Item fields the inventory screens read. */
export type ItemRow = {
  name: string;
  item_name: string;
  item_group: string | null;
  gst_hsn_code: string | null;
  stock_uom: string;
  is_stock_item: 0 | 1;
  disabled: 0 | 1;
};

/** One Bin: an item's stock in one warehouse, kept up to date by ERPNext on every stock movement. */
export type BinRow = {
  name: string;
  item_code: string;
  warehouse: string;
  actual_qty: number;
  reserved_qty: number;
  ordered_qty: number;
  projected_qty: number;
  stock_value: number;
};

/** A reorder level on an item (Item → Inventory → Auto re-order), per warehouse. */
export type ReorderRow = {
  name: string;
  parent: string;
  warehouse: string;
  warehouse_reorder_level: number;
  warehouse_reorder_qty: number;
};

/**
 * ERPNext's own reorder rule (erpnext/stock/reorder_item.py, `projected_qty <= reorder_level`):
 * an item is low in a warehouse when its projected quantity there is at or below the
 * reorder level set for that warehouse. No Bin yet means a projected quantity of 0.
 * (Reorder levels set on a warehouse group are not checked here yet.)
 */
export function isBelowReorderLevel(level: ReorderRow, bins: Pick<BinRow, "item_code" | "warehouse" | "projected_qty">[]) {
  if (!level.warehouse_reorder_level && !level.warehouse_reorder_qty) return false;
  const bin = bins.find((b) => b.item_code === level.parent && b.warehouse === level.warehouse);
  return (bin?.projected_qty ?? 0) <= level.warehouse_reorder_level;
}

/**
 * The status shown for an item (Lumen 26: In stock / Low stock), from ERPNext's numbers.
 * `qty` is the item's stock in all warehouses (undefined: the user can't read stock).
 */
export function itemStockStatus(
  item: Pick<ItemRow, "is_stock_item" | "disabled">,
  qty: number | undefined,
  low: boolean,
): { status: string; tone: Tone } | null {
  if (item.disabled) return { status: "Disabled", tone: "neutral" };
  if (!item.is_stock_item) return { status: "Service", tone: "brand" };
  if (qty === undefined) return null;
  if (qty <= 0) return { status: "Out of stock", tone: "danger" };
  if (low) return { status: "Low stock", tone: "warning" };
  return { status: "In stock", tone: "success" };
}

/** Our screen for each stock voucher type we have one for, and who may read that voucher (ERPNext's DocPerm). */
const VOUCHER_SCREENS: Record<string, { path: string; roles: string[] }> = {
  "Delivery Note": {
    path: "/sales/delivery",
    roles: ["Sales User", "Stock User", "Stock Manager", "Accounts User", "Delivery User", "Delivery Manager"],
  },
  "Purchase Receipt": { path: "/buying/receipts", roles: ["Purchase User", "Stock User", "Stock Manager", "Accounts User"] },
  "Sales Invoice": { path: "/sales/invoices", roles: INVOICE_ROLES },
  "Purchase Invoice": { path: "/buying/bills", roles: ["Purchase User", ...BILL_ROLES] },
};

/**
 * Our screen for a stock voucher, if we have one and the user may open it; otherwise null.
 * Stock Entry and Stock Reconciliation have no screen yet (Desk has them).
 */
export function voucherHref(voucherType: string, voucherNo: string, session: AppSession | null): string | null {
  const screen = VOUCHER_SCREENS[voucherType];
  if (!screen || !hasAnyRole(session, screen.roles)) return null;
  return `${screen.path}/${encodeURIComponent(voucherNo)}`;
}

/** A quantity as ERPNext stores it, without trailing zeros: 50 → "50", 2.5 → "2.5". */
export function formatQty(qty: number | null | undefined): string {
  if (qty === null || qty === undefined) return "";
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 3 }).format(qty);
}
