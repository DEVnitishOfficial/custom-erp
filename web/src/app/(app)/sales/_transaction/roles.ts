import type { AppSession } from "@/lib/frappe";

/*
 * Which buttons a user sees, from their ERPNext roles. This only keeps the
 * screen tidy: Frappe checks the real permission (DocPerm) on every call.
 */

/** Sales Invoice: read, create and submit (ERPNext's DocPerm). Sales roles have no access to invoices. */
export const INVOICE_ROLES = ["Accounts User", "Accounts Manager"];
/** Sales Invoice: cancel. ERPNext gives it to Accounts Manager only, not Accounts User. */
export const INVOICE_CANCEL_ROLES = ["Accounts Manager"];

export function hasAnyRole(session: AppSession | null, roles: string[]): boolean {
  return !!session && session.roles.some((role) => roles.includes(role));
}
