"use client";

import { FileText, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  Amount,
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
import { formatDate } from "@/lib/format";
import { useDocCount, useDocList } from "@/lib/queries";
import { useDebouncedValue } from "@/lib/use-debounced-value";

/* Sales → Quotations (Lumen screen 12). Same pattern as Customers. */

type QuotationRow = DocBase & {
  customer_name: string;
  party_name: string;
  transaction_date: string;
  valid_till: string | null;
  grand_total: number;
  currency: string;
  status: string;
};

const FIELDS = [
  "name",
  "customer_name",
  "party_name",
  "transaction_date",
  "valid_till",
  "grand_total",
  "currency",
  "status",
];

const TABS: { value: string; label: string; filters: Filter[] }[] = [
  { value: "all", label: "All", filters: [] },
  { value: "draft", label: "Draft", filters: [["status", "=", "Draft"]] },
  {
    value: "open",
    label: "Open",
    filters: [["status", "in", ["Open", "Replied"]]],
  },
  {
    value: "ordered",
    label: "Ordered",
    filters: [["status", "in", ["Ordered", "Partially Ordered"]]],
  },
  { value: "lost", label: "Lost", filters: [["status", "=", "Lost"]] },
  { value: "expired", label: "Expired", filters: [["status", "=", "Expired"]] },
];

const COLUMNS: DataColumn<QuotationRow>[] = [
  {
    key: "name",
    header: "Number",
    sortable: true,
    cell: (q) => (
      <Text as="span" variant="body-strong">
        {q.name}
      </Text>
    ),
  },
  {
    key: "customer_name",
    header: "Customer",
    sortable: true,
    cell: (q) => q.customer_name,
  },
  {
    key: "transaction_date",
    header: "Date",
    sortable: true,
    hideOnMobile: true,
    cell: (q) => formatDate(q.transaction_date, "short"),
  },
  {
    key: "valid_till",
    header: "Valid till",
    sortable: true,
    hideOnMobile: true,
    cell: (q) => (q.valid_till ? formatDate(q.valid_till, "short") : "–"),
  },
  {
    key: "grand_total",
    header: "Total",
    align: "right",
    sortable: true,
    cell: (q) => <Amount value={q.grand_total} currency={q.currency} />,
  },
  {
    key: "status",
    header: "Status",
    cell: (q) => <StatusPill status={q.status} />,
  },
];

export default function QuotationsPage() {
  const router = useRouter();
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>({
    field: "modified",
    order: "desc",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const search = useDebouncedValue(query.trim(), 300);
  const orFilters: Filter[] | undefined = search
    ? [
        ["name", "like", `%${search}%`],
        ["customer_name", "like", `%${search}%`],
      ]
    : undefined;
  const active = TABS.find((t) => t.value === tab) ?? TABS[0];

  const list = useDocList<QuotationRow>({
    doctype: "Quotation",
    fields: FIELDS,
    filters: active.filters,
    orFilters,
    orderBy: sort ? `${sort.field} ${sort.order}` : "modified desc",
    start: (page - 1) * pageSize,
    pageLength: pageSize,
  });

  // Counts on the tabs follow the search, like Lumen's chips.
  const counts: Record<string, number | undefined> = {
    all: useDocCount({
      doctype: "Quotation",
      filters: TABS[0].filters,
      orFilters,
    }).data,
    draft: useDocCount({
      doctype: "Quotation",
      filters: TABS[1].filters,
      orFilters,
    }).data,
    open: useDocCount({
      doctype: "Quotation",
      filters: TABS[2].filters,
      orFilters,
    }).data,
    ordered: useDocCount({
      doctype: "Quotation",
      filters: TABS[3].filters,
      orFilters,
    }).data,
    lost: useDocCount({
      doctype: "Quotation",
      filters: TABS[4].filters,
      orFilters,
    }).data,
    expired: useDocCount({
      doctype: "Quotation",
      filters: TABS[5].filters,
      orFilters,
    }).data,
  };

  return (
    <Page>
      <PageHeader
        title="Quotations"
        description="Offers sent to customers"
        actions={
          <Button asChild>
            <Link href="/sales/quotations/new">
              <Plus /> New quotation
            </Link>
          </Button>
        }
      />

      <div className="space-y-4">
        <StatusTabs
          label="Quotation status"
          tabs={TABS.map((t) => ({
            value: t.value,
            label: t.label,
            count: counts[t.value],
          }))}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />

        <FilterBar>
          <SearchInput
            aria-label="Search quotations"
            placeholder="Number or customer"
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
            title="Could not load quotations"
            action={
              <Button size="sm" variant="secondary" onClick={() => list.refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Quotations"
            columns={COLUMNS}
            rows={list.rows}
            loading={list.isFetching}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              setPage(1);
            }}
            onRowClick={(q) => router.push(`/sales/quotations/${encodeURIComponent(q.name)}`)}
            empty={
              search || tab !== "all" ? (
                <EmptyState
                  icon={<FileText />}
                  title="No quotations match"
                  description="Try another status or search."
                  action={
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setQuery("");
                        setTab("all");
                      }}
                    >
                      Show all
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<FileText />}
                  title="No quotations yet"
                  description="Make your first quotation: pick a customer and items, ERPNext adds the GST."
                  action={
                    <Button asChild>
                      <Link href="/sales/quotations/new">
                        <Plus /> New quotation
                      </Link>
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
            setPage(1);
          }}
        />
      </div>
    </Page>
  );
}
