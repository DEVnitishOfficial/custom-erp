// Reading and changing ERPNext documents, through Frappe's own whitelisted APIs
// (frappe/client.py and frappe/model/mapper.py). They check permissions and run
// ERPNext's validations, exactly as Desk does; we never write our own wrappers for
// standard documents (see docs/04-backend-app.md).
//
// In React screens, use the hooks in queries.ts: they add caching, loading
// states and refreshing after changes on top of these functions.

import { frappeGet, frappePost } from "./frappe";

/* ── Types ──────────────────────────────────────────────────────────────── */

/** Every ERPNext document has these. */
export type DocBase = {
  name: string;
  doctype?: string;
  /** 0 Draft, 1 Submitted, 2 Cancelled. */
  docstatus?: 0 | 1 | 2;
  /** Last change, "YYYY-MM-DD HH:mm:ss.SSSSSS". Frappe rejects a save of an older copy. */
  modified?: string;
  owner?: string;
  creation?: string;
};

/** One filter: [field, operator, value], e.g. ["status", "=", "Unpaid"], ["customer_name", "like", "%sharma%"]. */
export type Filter = [string, FilterOperator, unknown];
export type FilterOperator =
  | "="
  | "!="
  | ">"
  | "<"
  | ">="
  | "<="
  | "like"
  | "not like"
  | "in"
  | "not in"
  | "is"
  | "between"
  | "descendants of (inclusive)";

/** Filters as Frappe takes them: a list of [field, operator, value], or { field: value }. */
export type Filters = Filter[] | Record<string, unknown>;

export type ListParams = {
  doctype: string;
  /** Fields to return, e.g. ["name", "customer_name", "status"]. Default: name only. */
  fields?: string[];
  filters?: Filters;
  /** Any of these must match (e.g. search in several fields). */
  orFilters?: Filters;
  /** "modified desc", "posting_date asc". */
  orderBy?: string;
  /** First row to return, counted from 0. */
  start?: number;
  /** Rows per page. 0 returns everything; avoid that on big lists. */
  pageLength?: number;
  /**
   * For a child table (e.g. "Item Reorder"): the parent DocType ("Item"). Frappe then
   * checks read permission on the parent, as it does for the child rows of a form.
   */
  parent?: string;
};

/* ── Reading ────────────────────────────────────────────────────────────── */

/** Rows of a list: frappe.client.get_list (applies the user's permissions). */
export function getList<T extends object = DocBase>(params: ListParams, signal?: AbortSignal): Promise<T[]> {
  return frappeGet<T[]>(
    "frappe.client.get_list",
    {
      doctype: params.doctype,
      fields: params.fields ?? ["name"],
      filters: params.filters,
      or_filters: params.orFilters,
      order_by: params.orderBy,
      limit_start: params.start ?? 0,
      limit_page_length: params.pageLength ?? 20,
      parent: params.parent,
    },
    { signal },
  );
}

/** How many rows match: frappe.client.get_count. For "1–20 of 135". */
export function getCount(
  doctype: string,
  filters?: Filters,
  orFilters?: Filters,
  signal?: AbortSignal,
): Promise<number> {
  // get_count has no or_filters; with orFilters we count through get_list instead.
  // Frappe v16 takes SQL functions only in dict form: {"COUNT": "*", "as": "count"}.
  if (orFilters) {
    return frappeGet<{ count: number }[]>(
      "frappe.client.get_list",
      { doctype, fields: [{ COUNT: "*", as: "count" }], filters, or_filters: orFilters, limit_page_length: 1 },
      { signal },
    ).then((rows) => rows[0]?.count ?? 0);
  }
  return frappeGet<number>("frappe.client.get_count", { doctype, filters }, { signal });
}

/**
 * The total of one field over the matching rows, e.g. what customers owe:
 *   getSum("Sales Invoice", "outstanding_amount", [["docstatus", "=", 1]])
 * Frappe v16 takes SQL functions only in dict form: {"SUM": field, "as": "total"}.
 */
export function getSum(doctype: string, field: string, filters?: Filters, signal?: AbortSignal): Promise<number> {
  return frappeGet<{ total: number | null }[]>(
    "frappe.client.get_list",
    { doctype, fields: [{ SUM: field, as: "total" }], filters, limit_page_length: 1 },
    { signal },
  ).then((rows) => rows[0]?.total ?? 0);
}

/**
 * Totals of one field per value of another, e.g. what is owed per supplier:
 *   getSumsBy("Purchase Invoice", "outstanding_amount", "supplier", [["supplier", "in", names]])
 *   → { "Apex Furniture Supplies": 60180, ... }
 */
export function getSumsBy(
  doctype: string,
  field: string,
  groupBy: string,
  filters?: Filters,
  signal?: AbortSignal,
): Promise<Record<string, number>> {
  return frappeGet<Record<string, unknown>[]>(
    "frappe.client.get_list",
    { doctype, fields: [groupBy, { SUM: field, as: "total" }], filters, group_by: groupBy, limit_page_length: 0 },
    { signal },
  ).then((rows) => Object.fromEntries(rows.map((r) => [String(r[groupBy]), Number(r.total ?? 0)])));
}

/**
 * How many rows match, per value of a field, e.g. items in stock per warehouse:
 *   getCountsBy("Bin", "warehouse", [["actual_qty", ">", 0]])  → { "Stores - TD": 4, ... }
 */
export function getCountsBy(
  doctype: string,
  groupBy: string,
  filters?: Filters,
  signal?: AbortSignal,
): Promise<Record<string, number>> {
  return frappeGet<Record<string, unknown>[]>(
    "frappe.client.get_list",
    { doctype, fields: [groupBy, { COUNT: "*", as: "count" }], filters, group_by: groupBy, limit_page_length: 0 },
    { signal },
  ).then((rows) => Object.fromEntries(rows.map((r) => [String(r[groupBy]), Number(r.count ?? 0)])));
}

/** A column of a report, as ERPNext describes it. */
export type ReportColumn = { fieldname: string; label: string; fieldtype?: string; options?: string };

/** A headline figure some reports add, e.g. "Total Income" of the profit and loss. */
export type ReportSummary = { label: string; value: number | string; datatype?: string; currency?: string };

/** What a report returns. */
export type ReportResult<R = Record<string, unknown>> = {
  columns: ReportColumn[];
  /** One object per row, keyed by fieldname. */
  result: R[];
  /** The total row Frappe adds to reports with "Add Total Row" (e.g. Accounts Receivable). */
  total?: Record<string, unknown>;
  summary: ReportSummary[];
  /** A remark of the report's, e.g. "Previous Financial Year is not closed". */
  message?: string;
};

/**
 * Run one of ERPNext's script reports, as Desk's report view does
 * (frappe.desk.query_report.run). The report checks its own roles and the
 * user's permissions, and does all the calculating:
 *   runReport("Stock Ledger", { company, from_date, to_date, item_code: ["CHAIR-ERGO"] })
 * Filter names and formats are the report's own (see its .js file in ERPNext).
 * "Prepared" reports (run in the background, e.g. Stock Balance) are not supported yet.
 */
export function runReport<R = Record<string, unknown>>(
  reportName: string,
  filters: Record<string, unknown>,
  signal?: AbortSignal,
): Promise<ReportResult<R>> {
  type Raw = { columns?: ReportColumn[]; result?: (R | unknown[])[]; report_summary?: ReportSummary[]; message?: unknown };
  return frappeGet<Raw>(
    "frappe.desk.query_report.run",
    { report_name: reportName, filters, ignore_prepared_report: 0 },
    { signal },
  ).then((r) => {
    const columns = r.columns ?? [];
    const rows = r.result ?? [];
    // Frappe's own total row is a plain list in column order, not an object (query_report.py, add_total_row).
    const last = rows.at(-1);
    return {
      columns,
      result: rows.filter((row): row is R => !Array.isArray(row)),
      total: Array.isArray(last) ? Object.fromEntries(columns.map((c, i) => [c.fieldname, last[i]])) : undefined,
      summary: r.report_summary ?? [],
      message: typeof r.message === "string" ? r.message : undefined,
    };
  });
}

/** One whole document with its child tables: frappe.client.get. */
export function getDoc<T extends DocBase = DocBase>(doctype: string, name: string, signal?: AbortSignal): Promise<T> {
  return frappeGet<T>("frappe.client.get", { doctype, name }, { signal });
}

/** A few fields of one document: frappe.client.get_value. */
export function getValue<T extends object>(
  doctype: string,
  fields: string[],
  filters: Filters | string,
  signal?: AbortSignal,
): Promise<T> {
  return frappeGet<T>("frappe.client.get_value", { doctype, fieldname: fields, filters }, { signal });
}

/* ── Changing ───────────────────────────────────────────────────────────── */

/**
 * Save a document: creates it when it has no name yet, updates it otherwise
 * (frappe.client.save). Send the whole document as Frappe returned it,
 * including `modified`: Frappe refuses to save over a newer version
 * (TimestampMismatchError, "Document has been modified after you have opened it").
 * Returns the saved document, with ERPNext's calculated values (totals, taxes, status).
 */
export function saveDoc<T extends DocBase>(doc: Partial<T> & { doctype: string }): Promise<T> {
  return frappePost<T>("frappe.client.save", { doc });
}

/** Submit a saved draft (frappe.client.submit). Returns the submitted document. */
export function submitDoc<T extends DocBase>(doc: T & { doctype: string }): Promise<T> {
  return frappePost<T>("frappe.client.submit", { doc });
}

/** Cancel a submitted document (frappe.client.cancel). Returns the cancelled document. */
export function cancelDoc<T extends DocBase>(doctype: string, name: string): Promise<T> {
  return frappePost<T>("frappe.client.cancel", { doctype, name });
}

/** Delete a draft or cancelled document (frappe.client.delete). */
export function deleteDoc(doctype: string, name: string): Promise<void> {
  return frappePost<void>("frappe.client.delete", { doctype, name });
}

/**
 * The next document in a chain, filled from the source, not saved yet:
 *   makeMappedDoc("erpnext.selling.doctype.sales_order.sales_order.make_delivery_note", "SAL-ORD-2026-00014")
 * Uses frappe.model.mapper.make_mapped_doc, as Desk's "Create" button does.
 * Show the result in the form, then saveDoc() it.
 */
export function makeMappedDoc<T extends DocBase>(method: string, sourceName: string): Promise<T> {
  return frappePost<T>("frappe.model.mapper.make_mapped_doc", { method, source_name: sourceName });
}

/**
 * Fill and calculate a sales or buying document without saving it, with ERPNext's own
 * code (our backend: custom_erp_backend.api.transaction.prepare). Use it while the user
 * edits a quotation, order, delivery note, invoice, purchase order, goods receipt or
 * purchase bill: rows with only item_code and qty get name, UOM, price and GST rate;
 * totals, taxes and (on purchase bills) TDS are calculated.
 * `partyChanged`: the customer or supplier changed, so addresses, place of supply and
 * taxes are taken again from ERPNext.
 */
export function prepareDoc<T extends DocBase>(doc: Partial<T> & { doctype: string }, partyChanged = false): Promise<T> {
  return frappePost<T>("custom_erp_backend.api.transaction.prepare", { doc, party_changed: partyChanged });
}

/** Part of a payment that settles one invoice. */
export type PaymentAllocation = {
  reference_doctype: "Sales Invoice" | "Purchase Invoice";
  reference_name: string;
  allocated_amount: number;
};

/**
 * A Payment Entry for one customer's or supplier's invoices, filled by ERPNext and
 * not saved (our backend: custom_erp_backend.api.payment.prepare_payment). Sales
 * invoices make a "Receive" entry, purchase invoices a "Pay" entry. `paidAmount`
 * above the allocations stays unallocated (an advance). Save the result with
 * saveDoc(), then submitDoc().
 */
export function preparePayment<T extends DocBase>(args: {
  allocations: PaymentAllocation[];
  paidAmount?: number | null;
  modeOfPayment?: string | null;
  postingDate?: string | null;
}): Promise<T> {
  return frappePost<T>("custom_erp_backend.api.payment.prepare_payment", {
    allocations: args.allocations,
    paid_amount: args.paidAmount ?? undefined,
    mode_of_payment: args.modeOfPayment ?? undefined,
    posting_date: args.postingDate ?? undefined,
  });
}
