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

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  cancelDoc,
  type DocBase,
  deleteDoc,
  getCount,
  getDoc,
  getList,
  type ListParams,
  saveDoc,
  submitDoc,
} from "./frappe-docs";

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

/** One document with its child tables. Pass name = undefined to wait (e.g. a new document). */
export function useDoc<T extends DocBase = DocBase>(doctype: string, name: string | undefined) {
  return useQuery({
    queryKey: docKeys.one(doctype, name ?? ""),
    queryFn: ({ signal }) => getDoc<T>(doctype, name!, signal),
    enabled: Boolean(name),
  });
}

/* ── Changing ───────────────────────────────────────────────────────────── */

/**
 * After a change, put the returned document in the cache (its page shows it
 * at once) and mark the DocType's lists and counts as out of date.
 */
function useAfterChange(doctype: string) {
  const client = useQueryClient();
  return (doc?: DocBase) => {
    if (doc?.name) client.setQueryData(docKeys.one(doctype, doc.name), doc);
    return client.invalidateQueries({ queryKey: docKeys.lists(doctype) });
  };
}

/** Create or update a document. `error` is a FrappeError: show it with <ErrorAlert />. */
export function useSaveDoc<T extends DocBase = DocBase>(doctype: string) {
  const afterChange = useAfterChange(doctype);
  return useMutation({
    mutationFn: (doc: Partial<T>) => saveDoc<T>({ ...doc, doctype }),
    onSuccess: (doc) => afterChange(doc),
  });
}

/** Submit a saved draft. */
export function useSubmitDoc<T extends DocBase = DocBase>(doctype: string) {
  const afterChange = useAfterChange(doctype);
  return useMutation({
    mutationFn: (doc: T) => submitDoc<T>({ ...doc, doctype }),
    onSuccess: (doc) => afterChange(doc),
  });
}

/** Cancel a submitted document. */
export function useCancelDoc<T extends DocBase = DocBase>(doctype: string) {
  const afterChange = useAfterChange(doctype);
  return useMutation({
    mutationFn: (name: string) => cancelDoc<T>(doctype, name),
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
