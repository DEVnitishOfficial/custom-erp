"use client";

// React hooks for ERPNext data, built on TanStack Query (cache, loading states,
// cancelling old requests, refreshing after changes). Screens use these, not
// fetch() and not useEffect.
//
//   const list = useDocList({ doctype: "Customer", fields: [...], filters, orderBy, start, pageLength });
//   list.rows, list.total, list.isLoading, list.isFetching, list.error
//
//   const save = useSaveDoc("Customer");
//   save.mutate(doc, { onSuccess: (saved) => ... });  save.error → <ErrorAlert error={save.error} />

import { keepPreviousData, useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelDoc,
  type DocBase,
  deleteDoc,
  type Filter,
  getCount,
  getCountsBy,
  getDoc,
  getList,
  getSum,
  getSumsBy,
  type ListParams,
  makeMappedDoc,
  runReport,
  saveDoc,
  submitDoc,
} from "./frappe-docs";
import { frappePost } from "./frappe";

/* ── Cache keys ─────────────────────────────────────────────────────────── */

/**
 * Every cached ERPNext answer is filed under its DocType, so a change to one
 * Customer refreshes every Customer list and that Customer's page.
 */
export const docKeys = {
  all: (doctype: string) => ["doc", doctype] as const,
  lists: (doctype: string) => ["doc", doctype, "list"] as const,
  list: (params: ListParams) => ["doc", params.doctype, "list", params] as const,
  count: (params: Pick<ListParams, "doctype" | "filters" | "orFilters">) =>
    ["doc", params.doctype, "list", "count", params] as const,
  one: (doctype: string, name: string) => ["doc", doctype, "one", name] as const,
};

/* ── Reading ────────────────────────────────────────────────────────────── */

/**
 * One page of a list plus the total count, for DataTable and Pagination.
 * While the next page loads, the current rows stay on screen (isFetching is
 * true, isLoading is false), so the table dims instead of flashing empty.
 */
export function useDocList<T extends object = DocBase>(
  params: ListParams,
  options: { enabled?: boolean; withCount?: boolean } = {},
) {
  const { enabled = true, withCount = true } = options;

  const rows = useQuery({
    queryKey: docKeys.list(params),
    queryFn: ({ signal }) => getList<T>(params, signal),
    placeholderData: keepPreviousData,
    enabled,
  });

  const count = useQuery({
    queryKey: docKeys.count({ doctype: params.doctype, filters: params.filters, orFilters: params.orFilters }),
    queryFn: ({ signal }) => getCount(params.doctype, params.filters, params.orFilters, signal),
    placeholderData: keepPreviousData,
    enabled: enabled && withCount,
  });

  return {
    rows: rows.data ?? [],
    total: count.data,
    /** First load: nothing to show yet. */
    isLoading: rows.isLoading,
    /** Any load, including a new page or filter while old rows are shown. */
    isFetching: rows.isFetching || count.isFetching,
    error: rows.error ?? count.error,
    refetch: () => Promise.all([rows.refetch(), count.refetch()]),
  };
}

/** How many documents match, e.g. the counts on status tabs. */
export function useDocCount(params: Pick<ListParams, "doctype" | "filters" | "orFilters">, enabled = true) {
  return useQuery({
    queryKey: docKeys.count(params),
    queryFn: ({ signal }) => getCount(params.doctype, params.filters, params.orFilters, signal),
    enabled,
  });
}

/**
 * Several counts of one DocType at once, e.g. one per status tab. Returns the
 * counts in the same order (undefined while loading).
 */
export function useDocCounts(doctype: string, filtersList: Filter[][], orFilters?: Filter[]) {
  return useQueries({
    queries: filtersList.map((filters) => ({
      queryKey: docKeys.count({ doctype, filters, orFilters }),
      queryFn: ({ signal }: { signal: AbortSignal }) => getCount(doctype, filters, orFilters, signal),
    })),
    combine: (results) => results.map((r) => r.data),
  });
}

/** The total of one field over the matching rows, e.g. outstanding amounts. Refreshes with the DocType's lists. */
export function useDocSum(doctype: string, field: string, filters?: Filter[], enabled = true) {
  return useQuery({
    queryKey: [...docKeys.lists(doctype), "sum", field, filters] as const,
    queryFn: ({ signal }) => getSum(doctype, field, filters, signal),
    enabled,
  });
}

/** Totals of one field per value of another (e.g. payable per supplier). Refreshes with the DocType's lists. */
export function useDocSumsBy(doctype: string, field: string, groupBy: string, filters?: Filter[], enabled = true) {
  return useQuery({
    queryKey: [...docKeys.lists(doctype), "sums", field, groupBy, filters] as const,
    queryFn: ({ signal }) => getSumsBy(doctype, field, groupBy, filters, signal),
    enabled,
  });
}

/** How many rows match per value of a field (e.g. items in stock per warehouse). Refreshes with the DocType's lists. */
export function useDocCountsBy(doctype: string, groupBy: string, filters?: Filter[], enabled = true) {
  return useQuery({
    queryKey: [...docKeys.lists(doctype), "counts", groupBy, filters] as const,
    queryFn: ({ signal }) => getCountsBy(doctype, groupBy, filters, signal),
    enabled,
  });
}

/**
 * One of ERPNext's script reports, e.g. the Stock Ledger, run on the server with
 * these filters. While new filters load, the old rows stay on screen.
 *   const ledger = useReport<LedgerRow>("Stock Ledger", { company, from_date, to_date });
 *   ledger.data?.result
 * Reports are filed under "report", not under a DocType, so they refresh when the
 * page is opened again or the window regains focus, not after a save elsewhere.
 */
export function useReport<R = Record<string, unknown>>(
  reportName: string,
  filters: Record<string, unknown>,
  enabled = true,
) {
  return useQuery({
    queryKey: ["report", reportName, filters] as const,
    queryFn: ({ signal }) => runReport<R>(reportName, filters, signal),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** One document with its child tables. Pass name = undefined to wait (e.g. a new document). */
export function useDoc<T extends DocBase = DocBase>(doctype: string, name: string | undefined) {
  return useQuery({
    queryKey: docKeys.one(doctype, name ?? ""),
    queryFn: ({ signal }) => getDoc<T>(doctype, name!, signal),
    enabled: Boolean(name),
  });
}

/**
 * The next document in a chain, filled by ERPNext but not saved, as Desk's
 * "Create" button makes it (Quotation → Sales Order → Delivery Note). Made
 * once per visit: it is a new unsaved document each time, so it is not cached.
 *   const order = useMappedDoc("erpnext.selling.doctype.quotation.quotation.make_sales_order", "SAL-QTN-2026-00001");
 */
export function useMappedDoc<T extends DocBase = DocBase>(method: string, sourceName: string | null) {
  return useQuery({
    queryKey: ["mapped", method, sourceName],
    queryFn: () => makeMappedDoc<T>(method, sourceName ?? ""),
    enabled: Boolean(sourceName),
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
}

/* ── Changing ───────────────────────────────────────────────────────────── */

/**
 * Options for the hooks that change a document. `related`: other DocTypes the
 * change also updates on the server, refreshed afterwards. Example: submitting
 * a Sales Order sets its Quotation to "Ordered", so the order form passes
 * `{ related: ["Quotation"] }`.
 */
export type ChangeOptions = { related?: string[] };

/**
 * After a change, put the returned document in the cache (its page shows it
 * at once) and mark the DocType's lists and counts as out of date, and
 * everything cached for the related DocTypes.
 */
function useAfterChange(doctype: string, { related = [] }: ChangeOptions = {}) {
  const client = useQueryClient();
  return (doc?: DocBase) => {
    if (doc?.name) client.setQueryData(docKeys.one(doctype, doc.name), doc);
    for (const other of related) void client.invalidateQueries({ queryKey: docKeys.all(other) });
    return client.invalidateQueries({ queryKey: docKeys.lists(doctype) });
  };
}

/** Create or update a document. `error` is a FrappeError: show it with <ErrorAlert />. */
export function useSaveDoc<T extends DocBase = DocBase>(doctype: string, options?: ChangeOptions) {
  const afterChange = useAfterChange(doctype, options);
  return useMutation({
    mutationFn: (doc: Partial<T>) => saveDoc<T>({ ...doc, doctype }),
    onSuccess: (doc) => afterChange(doc),
  });
}

/** Submit a saved draft. */
export function useSubmitDoc<T extends DocBase = DocBase>(doctype: string, options?: ChangeOptions) {
  const afterChange = useAfterChange(doctype, options);
  return useMutation({
    mutationFn: (doc: T) => submitDoc<T>({ ...doc, doctype }),
    onSuccess: (doc) => afterChange(doc),
  });
}

/** Cancel a submitted document. */
export function useCancelDoc<T extends DocBase = DocBase>(doctype: string, options?: ChangeOptions) {
  const afterChange = useAfterChange(doctype, options);
  return useMutation({
    mutationFn: (name: string) => cancelDoc<T>(doctype, name),
    onSuccess: (doc) => afterChange(doc),
  });
}

/**
 * Run a whitelisted method that changes one document and returns nothing,
 * then load the document again. Example, Sales Order "Put on hold":
 *   const status = useDocMethod("Sales Order", "erpnext.selling.doctype.sales_order.sales_order.update_status");
 *   status.mutate({ name: "SAL-ORD-2026-00001", status: "On Hold" });
 */
export function useDocMethod<T extends DocBase = DocBase>(doctype: string, method: string, options?: ChangeOptions) {
  const afterChange = useAfterChange(doctype, options);
  return useMutation({
    mutationFn: async ({ name, ...args }: { name: string } & Record<string, unknown>) => {
      await frappePost(method, { name, ...args });
      return getDoc<T>(doctype, name);
    },
    onSuccess: (doc) => afterChange(doc),
  });
}

/** Delete a draft or cancelled document. */
export function useDeleteDoc(doctype: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => deleteDoc(doctype, name),
    onSuccess: (_, name) => {
      client.removeQueries({ queryKey: docKeys.one(doctype, name) });
      return client.invalidateQueries({ queryKey: docKeys.lists(doctype) });
    },
  });
}
