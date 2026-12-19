import { LEDGER_REPORT_ROLES, PAYABLES_REPORT_ROLES, RECEIVABLES_REPORT_ROLES } from "../../_transaction/roles";

/*
 * The reports we show (Lumen screen 35), in one place: the /reports page, the menu
 * and the breadcrumb read this list. `roles` are the report's own roles in ERPNext
 * (its Report document); Frappe checks them again on every run.
 */

type ReportEntry = { href: string; title: string; description: string; group: string; roles: string[] };

export const REPORTS: ReportEntry[] = [
  {
    href: "/reports/profit-and-loss",
    title: "Profit and loss",
    description: "Income, expenses and the profit for a period",
    group: "Financial",
    roles: LEDGER_REPORT_ROLES,
  },
  {
    href: "/reports/balance-sheet",
    title: "Balance sheet",
    description: "What the company owns and owes on a date",
    group: "Financial",
    roles: LEDGER_REPORT_ROLES,
  },
  {
    href: "/reports/trial-balance",
    title: "Trial balance",
    description: "Opening, movement and closing of every account",
    group: "Financial",
    roles: LEDGER_REPORT_ROLES,
  },
  {
    href: "/reports/general-ledger",
    title: "General ledger",
    description: "Every entry, by account, party and date",
    group: "Financial",
    roles: LEDGER_REPORT_ROLES,
  },
  {
    href: "/reports/receivables",
    title: "Receivables ageing",
    description: "Unpaid sales invoices, by how late they are",
    group: "Receivables and payables",
    roles: RECEIVABLES_REPORT_ROLES,
  },
  {
    href: "/reports/payables",
    title: "Payables ageing",
    description: "Unpaid supplier bills, by how late they are",
    group: "Receivables and payables",
    roles: PAYABLES_REPORT_ROLES,
  },
];

/** Everyone who can open at least one report. */
export const REPORT_ROLES = [...new Set(REPORTS.flatMap((r) => r.roles))];

/** ERPNext puts the names of its own total rows in quotes: "'Total Income (Credit)'" → "Total Income (Credit)". */
export function rowLabel(name: string | null | undefined): string {
  return (name ?? "").replace(/^'(.*)'$/, "$1");
}

/** True for a total row of ERPNext's, which is not an account. */
export function isTotalLabel(name: string | null | undefined): boolean {
  return /^'.*'$/.test(name ?? "");
}

/** The general ledger, filtered: what an account or a party in another report opens. */
export function ledgerHref(filters: { account?: string; from?: string; to?: string; party_type?: string; party?: string }) {
  const query = new URLSearchParams(Object.entries(filters).filter((e): e is [string, string] => Boolean(e[1])));
  return `/reports/general-ledger?${query}` as const;
}
