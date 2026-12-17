"use client";

import { Plus, Truck } from "lucide-react";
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
import { useDocCount, useDocList, useDocSumsBy } from "@/lib/queries";
import { useDebouncedValue } from "@/lib/use-debounced-value";

import { hasAnyRole, SUPPLIER_CREATE_ROLES } from "../../_transaction/roles";
import { useSession } from "../../app-frame";
import { NewSupplierDialog } from "./new-supplier-dialog";

/*
 * Purchases → Suppliers (Lumen screen 20): GSTIN, the TDS category ERPNext deducts
 * on their bills, and what we still owe them (outstanding purchase bills).
 */

type Supplier = DocBase & {
  supplier_name: string;
  supplier_group: string | null;
  gstin: string | null;
  pan: string | null;
  tax_withholding_category: string | null;
  disabled: 0 | 1;
};

const FIELDS = ["name", "supplier_name", "supplier_group", "gstin", "pan", "tax_withholding_category", "disabled"];

const TAB_FILTERS: Record<string, Filter[]> = {
  all: [],
  active: [["disabled", "=", 0]],
  disabled: [["disabled", "=", 1]],
};

/** "Professional Fees - Company" → "Professional Fees" (the PAN type suffix is India Compliance's). */
const tdsLabel = (category: string) => category.replace(/\s-\s(Company|Individual|No PAN \/ Invalid PAN)$/, "");

export default function SuppliersPage() {
  const session = useSession();
  const canAdd = hasAnyRole(session, SUPPLIER_CREATE_ROLES);
  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>({ field: "modified", order: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [adding, setAdding] = useState(false);

  const search = useDebouncedValue(query.trim(), 300);
  const orFilters: Filter[] | undefined = search
    ? [
        ["supplier_name", "like", `%${search}%`],
        ["name", "like", `%${search}%`],
        ["gstin", "like", `%${search}%`],
      ]
    : undefined;

  const list = useDocList<Supplier>({
    doctype: "Supplier",
    fields: FIELDS,
    filters: TAB_FILTERS[tab],
    orFilters,
    orderBy: sort ? `${sort.field} ${sort.order}` : "modified desc",
    start: (page - 1) * pageSize,
    pageLength: pageSize,
  });
  const names = list.rows.map((r) => r.name);
  const payable = useDocSumsBy(
    "Purchase Invoice",
    "outstanding_amount",
    "supplier",
    [
      ["supplier", "in", names],
      ["docstatus", "=", 1],
    ],
    names.length > 0,
  );

  const counts = {
    all: useDocCount({ doctype: "Supplier", filters: TAB_FILTERS.all, orFilters }).data,
    active: useDocCount({ doctype: "Supplier", filters: TAB_FILTERS.active, orFilters }).data,
    disabled: useDocCount({ doctype: "Supplier", filters: TAB_FILTERS.disabled, orFilters }).data,
  };

  const columns: DataColumn<Supplier>[] = [
    {
      key: "supplier_name",
      header: "Supplier",
      sortable: true,
      cell: (s) => (
        <div className="min-w-0">
          <Text as="div" variant="body-strong" className="truncate">
            {s.supplier_name}
          </Text>
          <Text as="div" variant="small" className="truncate">
            {[s.name !== s.supplier_name && s.name, s.supplier_group].filter(Boolean).join(" · ")}
          </Text>
        </div>
      ),
    },
    {
      key: "gstin",
      header: "GSTIN",
      hideOnMobile: true,
      cell: (s) => s.gstin || <Text as="span" variant="small">Unregistered</Text>,
    },
    {
      key: "tax_withholding_category",
      header: "TDS",
      hideOnMobile: true,
      cell: (s) =>
        s.tax_withholding_category ? tdsLabel(s.tax_withholding_category) : <Text as="span" variant="small">None</Text>,
    },
    {
      key: "payable",
      header: "Payable",
      align: "right",
      cell: (s) => <Amount value={payable.data ? (payable.data[s.name] ?? 0) : null} />,
    },
    {
      key: "disabled",
      header: "Status",
      cell: (s) => (s.disabled ? <StatusPill status="Disabled" /> : <StatusPill status="Active" tone="success" />),
    },
  ];

  const addButton = canAdd && (
    <Button onClick={() => setAdding(true)}>
      <Plus /> Add supplier
    </Button>
  );

  return (
    <Page>
      <PageHeader title="Suppliers" description="Vendor master and balances" actions={addButton || undefined} />

      <div className="space-y-4">
        <StatusTabs
          label="Supplier status"
          tabs={[
            { value: "all", label: "All", count: counts.all },
            { value: "active", label: "Active", count: counts.active },
            { value: "disabled", label: "Disabled", count: counts.disabled },
          ]}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />

        <FilterBar>
          <SearchInput
            aria-label="Search suppliers"
            placeholder="Supplier name or GSTIN"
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
            title="Could not load suppliers"
            action={
              <Button size="sm" variant="secondary" onClick={() => list.refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Suppliers"
            columns={columns}
            rows={list.rows}
            loading={list.isFetching}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              setPage(1);
            }}
            empty={
              search ? (
                <EmptyState
                  icon={<Truck />}
                  title="No suppliers match"
                  description={`Nothing found for "${search}".`}
                  action={
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Truck />}
                  title="No suppliers yet"
                  description="Add a supplier to place purchase orders and enter their bills."
                  action={addButton || undefined}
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

      {canAdd && <NewSupplierDialog open={adding} onOpenChange={setAdding} />}
    </Page>
  );
}
