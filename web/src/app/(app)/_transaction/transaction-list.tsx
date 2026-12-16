"use client";

import { Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import {
  Button,
  type DataColumn,
  DataTable,
  EmptyState,
  ErrorAlert,
  FilterBar,
  Page,
  PageHeader,
  Pagination,
  SearchInput,
  type SortState,
  StatusTabs,
} from "@/components/brand";
import type { DocBase, Filter } from "@/lib/frappe-docs";
import { useDocCounts, useDocList } from "@/lib/queries";
import { useDebouncedValue } from "@/lib/use-debounced-value";

/*
 * The list page of a sales or buying document (quotations, orders, deliveries,
 * invoices, purchase orders, receipts, bills): status tabs with counts, search over
 * number and customer or supplier, sort, paging, and a click on a row opens the
 * document. ERPNext does the filtering and counting.
 */

export type ListTab = { value: string; label: string; filters: Filter[] };

export function TransactionList<R extends DocBase>({
  doctype,
  path,
  title,
  description,
  plural,
  newLabel,
  emptyText,
  icon,
  fields,
  tabs,
  columns,
  above,
  canCreate = true,
  partyNameField = "customer_name",
}: {
  doctype: string;
  /** The list's URL; documents open at `${path}/NAME`, the new form at `${path}/new`. */
  path: string;
  title: string;
  description: string;
  /** Lower case, for labels and messages: "quotations", "orders". */
  plural: string;
  newLabel: string;
  /** The empty state's text before anything exists. */
  emptyText: string;
  icon: ReactNode;
  fields: string[];
  tabs: ListTab[];
  columns: DataColumn<R>[];
  /** Shown between the header and the tabs, e.g. the orders waiting for delivery. */
  above?: ReactNode;
  /** False hides "New …" (the user's roles can't create this DocType). */
  canCreate?: boolean;
  /** The party's name field, searched with the number: "customer_name" or "supplier_name". */
  partyNameField?: "customer_name" | "supplier_name";
}) {
  const router = useRouter();
  const [tab, setTab] = useState(tabs[0].value);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>({ field: "modified", order: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const search = useDebouncedValue(query.trim(), 300);
  const orFilters: Filter[] | undefined = search
    ? [
        ["name", "like", `%${search}%`],
        [partyNameField, "like", `%${search}%`],
      ]
    : undefined;
  const active = tabs.find((t) => t.value === tab) ?? tabs[0];

  const list = useDocList<R>({
    doctype,
    fields,
    filters: active.filters,
    orFilters,
    orderBy: sort ? `${sort.field} ${sort.order}` : "modified desc",
    start: (page - 1) * pageSize,
    pageLength: pageSize,
  });
  // Counts on the tabs follow the search, like Lumen's chips.
  const counts = useDocCounts(
    doctype,
    tabs.map((t) => t.filters),
    orFilters,
  );

  const newButton = canCreate && (
    <Button asChild>
      <Link href={`${path}/new`}>
        <Plus /> {newLabel}
      </Link>
    </Button>
  );

  return (
    <Page>
      <PageHeader title={title} description={description} actions={newButton || undefined} />

      {above}

      <div className="space-y-4">
        <StatusTabs
          label={`${title} status`}
          tabs={tabs.map((t, i) => ({ value: t.value, label: t.label, count: counts[i] }))}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />

        <FilterBar>
          <SearchInput
            aria-label={`Search ${plural}`}
            placeholder={partyNameField === "supplier_name" ? "Number or supplier" : "Number or customer"}
            value={query}
            onValueChange={(v) => {
              setQuery(v);
              setPage(1);
            }}
          />
        </FilterBar>

        {list.error ? (
          <ErrorAlert
            error={list.error}
            title={`Could not load ${plural}`}
            action={
              <Button size="sm" variant="secondary" onClick={() => list.refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <DataTable
            label={title}
            columns={columns}
            rows={list.rows}
            loading={list.isFetching}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              setPage(1);
            }}
            onRowClick={(row) => router.push(`${path}/${encodeURIComponent(row.name)}`)}
            empty={
              search || tab !== tabs[0].value ? (
                <EmptyState
                  icon={icon}
                  title={`No ${plural} match`}
                  description="Try another status or search."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setQuery("");
                        setTab(tabs[0].value);
                      }}
                    >
                      Show all
                    </Button>
                  }
                />
              ) : (
                <EmptyState icon={icon} title={`No ${plural} yet`} description={emptyText} action={newButton || undefined} />
              )
            }
          />
        )}

        <Pagination
          page={page}
          pageSize={pageSize}
          total={list.total}
          onPageChange={setPage}
          onPageSizeChange={(s) => {
            setPageSize(s);
            setPage(1);
          }}
        />
      </div>
    </Page>
  );
}
