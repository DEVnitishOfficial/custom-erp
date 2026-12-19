import type { AppSession } from "@/lib/frappe";

import { BILL_ROLES, hasAnyRole, INVOICE_ROLES } from "./roles";

/** Our screen for each voucher type we have one for, and who may read that voucher (ERPNext's DocPerm). */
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
 * Our screen for a voucher named in a ledger or report, if we have one and the user may open it; otherwise null.
 * Stock Entry, Stock Reconciliation, Payment Entry and Journal Entry have no screen yet (Desk has them).
 */
export function voucherHref(voucherType: string, voucherNo: string, session: AppSession | null): string | null {
  const screen = VOUCHER_SCREENS[voucherType];
  if (!screen || !hasAnyRole(session, screen.roles)) return null;
  return `${screen.path}/${encodeURIComponent(voucherNo)}`;
}
