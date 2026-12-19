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

/* Inventory (D31) */

/** Item and Warehouse: create and edit. Only Item Manager; Stock Manager and Stock User only read them. */
export const ITEM_CREATE_ROLES = ["Item Manager"];
/** Bin (stock per item and warehouse): read. Item Manager has no access, so it sees items without stock. */
export const STOCK_READ_ROLES = ["Stock User", "Stock Manager", "Sales User", "Sales Manager", "Purchase User", "Purchase Manager"];
/** The Stock Ledger report and Stock Ledger Entry: read (the report's roles). */
export const STOCK_LEDGER_ROLES = ["Stock User", "Accounts Manager"];
/**
 * Item Price: create. Saving an item with a selling rate makes ERPNext add an Item Price
 * (Item.after_insert) with the user's own permissions, so only these roles get the field.
 */
export const ITEM_PRICE_ROLES = ["Sales Master Manager"];
/** Item Tax Template: read, which picking one needs (Item Manager can't, in Desk either). */
export const ITEM_TAX_READ_ROLES = ["Accounts User", "Accounts Manager", "System Manager"];

/* Reports (D32): the roles on ERPNext's Report documents */

/** Trial Balance, Profit and Loss Statement, Balance Sheet, General Ledger. */
export const LEDGER_REPORT_ROLES = ["Accounts User", "Accounts Manager", "Auditor"];
/** Accounts Receivable. */
export const RECEIVABLES_REPORT_ROLES = ["Accounts User", "Accounts Manager"];
/**
 * Accounts Payable. The report also lists Purchase User, but it reads Journal Entry, which
 * that role can't, so ERPNext refuses it (in Desk too).
 */
export const PAYABLES_REPORT_ROLES = ["Accounts User", "Accounts Manager", "Auditor"];

export function hasAnyRole(session: AppSession | null, roles: string[]): boolean {
  return !!session && session.roles.some((role) => roles.includes(role));
}
