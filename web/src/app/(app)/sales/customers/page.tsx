"use client";

import { Plus, Users } from "lucide-react";
import { useState } from "react";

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
  StatusPill,
  StatusTabs,
  Text,
} from "@/components/brand";
import type { DocBase, Filter } from "@/lib/frappe-docs";
import { useDocCount, useDocList } from "@/lib/queries";
import { useDebouncedValue } from "@/lib/use-debounced-value";

import { NewCustomerDialog } from "./new-customer-dialog";

/*
 * Sales → Customers (Lumen screen 11). The first screen on the data layer:
 * ERPNext filters, searches, sorts, pages and counts; this page only keeps
 * the user's choices and shows the answer.
 * Receivable balances come with the Receivables screen.
 */

type Customer = DocBase & {
  customer_name: string;
  customer_type: string;
  customer_group: string | null;
  territory: string | null;
  gstin: string | null;
  disabled: 0 | 1;
};

const FIELDS = ["name", "customer_name", "customer_type", "customer_group", "territory", "gstin", "disabled"];

const TAB_FILTERS: Record<string, Filter[]> = {
  all: [],
  active: [["disabled", "=", 0]],
  disabled: [["disabled", "=", 1]],
};

const COLUMNS: DataColumn<Customer>[] = [
  {
    key: "customer_name",
    header: "Customer",
    sortable: true,
    cell: (c) => (
      <div className="min-w-0">
        <Text as="div" variant="body-strong" className="truncate">
          {c.customer_name}
        </Text>
        <Text as="div" variant="small" className="truncate">
          {/* ERPNext adds " - 1" to a repeated name: show the record name when it differs. */}
          {c.name !== c.customer_name ? `${c.name} · ${c.customer_type}` : c.customer_type}
        </Text>
      </div>
    ),
  },
  { key: "gstin", header: "GSTIN", hideOnMobile: true, cell: (c) => c.gstin || <Text as="span" variant="small">Unregistered</Text> },
  { key: "customer_group", header: "Group", sortable: true, hideOnMobile: true, cell: (c) => c.customer_group ?? "" },
  { key: "territory", header: "Territory", sortable: true, hideOnMobile: true, cell: (c) => c.territory ?? "" },
  {
    key: "disabled",
    header: "Status",
    cell: (c) => (c.disabled ? <StatusPill status="Disabled" /> : <StatusPill status="Active" tone="success" />),
  },
];

export default function CustomersPage() {
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>({ field: "modified", order: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [adding, setAdding] = useState(false);

  const search = useDebouncedValue(query.trim(), 300);
  const orFilters: Filter[] | undefined = search
    ? [
        ["customer_name", "like", `%${search}%`],
        ["name", "like", `%${search}%`],
        ["gstin", "like", `%${search}%`],
      ]
    : undefined;

  const list = useDocList<Customer>({
    doctype: "Customer",
    fields: FIELDS,
    filters: TAB_FILTERS[tab],
    orFilters,
    orderBy: sort ? `${sort.field} ${sort.order}` : "modified desc",
    start: (page - 1) * pageSize,
    pageLength: pageSize,
  });

  // Counts on the tabs follow the search, like Lumen's chips.
  const counts = {
    all: useDocCount({ doctype: "Customer", filters: TAB_FILTERS.all, orFilters }).data,
    active: useDocCount({ doctype: "Customer", filters: TAB_FILTERS.active, orFilters }).data,
    disabled: useDocCount({ doctype: "Customer", filters: TAB_FILTERS.disabled, orFilters }).data,
  };

  const resetPage = () => setPage(1);

  return (
    <Page>
      <PageHeader
        title="Customers"
        description="Contacts, GSTIN and groups"
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus /> Add customer
          </Button>
        }
      />

      <div className="space-y-4">
        <StatusTabs
          label="Customer status"
          tabs={[
            { value: "all", label: "All", count: counts.all },
            { value: "active", label: "Active", count: counts.active },
            { value: "disabled", label: "Disabled", count: counts.disabled },
          ]}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            resetPage();
          }}
        />

        <FilterBar>
          <SearchInput
            aria-label="Search customers"
            placeholder="Customer name or GSTIN"
            value={query}
            onValueChange={(v) => {
              setQuery(v);
              resetPage();
            }}
          />
        </FilterBar>

        {list.error ? (
          <ErrorAlert
            error={list.error}
            title="Could not load customers"
            action={
              <Button size="sm" variant="secondary" onClick={() => list.refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Customers"
            columns={COLUMNS}
            rows={list.rows}
            loading={list.isFetching}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              resetPage();
            }}
            empty={
              search ? (
                <EmptyState
                  icon={<Users />}
                  title="No customers match"
                  description={`Nothing found for "${search}".`}
                  action={
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Users />}
                  title="No customers yet"
                  description="Add your first customer to start quoting and invoicing."
                  action={
                    <Button onClick={() => setAdding(true)}>
                      <Plus /> Add customer
                    </Button>
                  }
                />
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
            resetPage();
          }}
        />
      </div>

      <NewCustomerDialog open={adding} onOpenChange={setAdding} />
    </Page>
  );
}
