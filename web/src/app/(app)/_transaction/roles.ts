import type { AppSession } from "@/lib/frappe";

/*
 * Which buttons a user sees, from their ERPNext roles. This only keeps the
 * screen tidy: Frappe checks the real permission (DocPerm) on every call.
 */

/** Sales Invoice: read, create and submit (ERPNext's DocPerm). Sales roles have no access to invoices. */
export const INVOICE_ROLES = ["Accounts User", "Accounts Manager"];
/** Sales Invoice: cancel. ERPNext gives it to Accounts Manager only, not Accounts User. */
export const INVOICE_CANCEL_ROLES = ["Accounts Manager"];

/** Supplier: only Purchase Master Manager creates suppliers; Purchase User only reads them. */
export const SUPPLIER_CREATE_ROLES = ["Purchase Master Manager"];
/** Purchase Order: create, submit, cancel. */
export const PURCHASE_ROLES = ["Purchase User", "Purchase Manager"];
/** Purchase Order: read. Accounts roles can't read orders (they bill from receipts). */
export const ORDER_READ_ROLES = ["Purchase User", "Purchase Manager", "Stock User"];
/**
 * Purchase Receipt (goods receipt): create, submit, cancel. ERPNext also gives these to
 * Stock User and Stock Manager, but they can't read the supplier's Address (only their
 * own), which making a receipt needs, so with standard permissions only Purchase User
 * can make one (in Desk too). A client whose storekeepers receive goods gives Stock
 * User read on Address in Role Permissions, then adds it here.
 */
export const RECEIPT_ROLES = ["Purchase User"];
/** Purchase Invoice (bill): create, submit and cancel are the accounts roles'; Purchase User only reads it. */
export const BILL_ROLES = ["Accounts User", "Accounts Manager"];

export function hasAnyRole(session: AppSession | null, roles: string[]): boolean {
  return !!session && session.roles.some((role) => roles.includes(role));
}
