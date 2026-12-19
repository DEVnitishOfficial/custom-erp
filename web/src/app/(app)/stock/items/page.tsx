"use client";

import { Package, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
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
import type { Filter } from "@/lib/frappe-docs";
import { useDocCounts, useDocList, useDocSumsBy } from "@/lib/queries";
import { useDebouncedValue } from "@/lib/use-debounced-value";

import { hasAnyRole, ITEM_CREATE_ROLES, STOCK_READ_ROLES } from "../../_transaction/roles";
import { useSession } from "../../app-frame";
import {
  type BinRow,
  formatQty,
  isBelowReorderLevel,
  type ItemRow,
  itemStockStatus,
  type ReorderRow,
} from "../_stock/stock";
import { NewItemDialog } from "./new-item-dialog";

/*
 * Inventory → Items (Lumen screen 26): products and services, their HSN/SAC code,
 * unit and stock. ERPNext filters, searches, sorts and pages; the stock is the
 * sum of the item's Bins (one per warehouse), added up by the database.
 *
 * Lumen's chips are stock statuses (In stock, Low stock). Those can't be filtered
 * on the server without our own API, so the tabs are kinds of item and the stock
 * status shows on each row (D31).
 */

const FIELDS = ["name", "item_name", "item_group", "gst_hsn_code", "stock_uom", "is_stock_item", "disabled"];

const TABS = [
  { value: "all", label: "All", filters: [] as Filter[] },
  { value: "stock", label: "Stock items", filters: [["is_stock_item", "=", 1], ["disabled", "=", 0]] as Filter[] },
  { value: "services", label: "Services", filters: [["is_stock_item", "=", 0], ["disabled", "=", 0]] as Filter[] },
  { value: "disabled", label: "Disabled", filters: [["disabled", "=", 1]] as Filter[] },
];

export default function ItemsPage() {
  const router = useRouter();
  const session = useSession();
  const canAdd = hasAnyRole(session, ITEM_CREATE_ROLES);
  const canSeeStock = hasAnyRole(session, STOCK_READ_ROLES);

  const [tab, setTab] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortState>({ field: "modified", order: "desc" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [adding, setAdding] = useState(false);

  const search = useDebouncedValue(query.trim(), 300);
  const orFilters: Filter[] | undefined = search
    ? [
        ["item_name", "like", `%${search}%`],
        ["name", "like", `%${search}%`],
        ["gst_hsn_code", "like", `%${search}%`],
      ]
    : undefined;

  const list = useDocList<ItemRow>({
    doctype: "Item",
    fields: FIELDS,
    filters: TABS.find((t) => t.value === tab)?.filters,
    orFilters,
    orderBy: sort ? `${sort.field} ${sort.order}` : "modified desc",
    start: (page - 1) * pageSize,
    pageLength: pageSize,
  });

  // Stock of the items on this page: totals per item from Bin, and the reorder check.
  const stockCodes = list.rows.filter((r) => r.is_stock_item).map((r) => r.name);
  const withStock = canSeeStock && stockCodes.length > 0;
  const stock = useDocSumsBy("Bin", "actual_qty", "item_code", [["item_code", "in", stockCodes]], withStock);
  const reorder = useDocList<ReorderRow>(
    {
      doctype: "Item Reorder",
      parent: "Item",
      fields: ["name", "parent", "warehouse", "warehouse_reorder_level", "warehouse_reorder_qty"],
      filters: [["parent", "in", stockCodes]],
      pageLength: 0,
    },
    { enabled: withStock, withCount: false },
  );
  const reorderItems = [...new Set(reorder.rows.map((r) => r.parent))];
  const bins = useDocList<BinRow>(
    {
      doctype: "Bin",
      fields: ["name", "item_code", "warehouse", "projected_qty"],
      filters: [["item_code", "in", reorderItems]],
      pageLength: 0,
    },
    { enabled: withStock && reorderItems.length > 0, withCount: false },
  );

  const counts = useDocCounts(
    "Item",
    TABS.map((t) => t.filters),
    orFilters,
  );

  const columns: DataColumn<ItemRow>[] = [
    {
      key: "item_name",
      header: "Item",
      sortable: true,
      cell: (i) => (
        // Narrow on phones, so the stock and status stay on the screen.
        <div className="max-w-32 sm:max-w-none">
          <Text as="div" variant="body-strong" className="truncate">
            {i.item_name}
          </Text>
          <Text as="div" variant="small" className="truncate">
            {[i.name !== i.item_name && i.name, i.item_group].filter(Boolean).join(" · ")}
          </Text>
        </div>
      ),
    },
    { key: "gst_hsn_code", header: "HSN/SAC", sortable: true, hideOnMobile: true, cell: (i) => i.gst_hsn_code ?? "" },
    { key: "stock_uom", header: "Unit", hideOnMobile: true, cell: (i) => i.stock_uom },
    ...(canSeeStock
      ? [
          {
            key: "stock",
            header: "Stock",
            align: "right" as const,
            cell: (i: ItemRow) =>
              i.is_stock_item ? (
                stock.data ? formatQty(stock.data[i.name] ?? 0) : ""
              ) : (
                <Text as="span" variant="small">
                  n/a
                </Text>
              ),
          },
        ]
      : []),
    {
      key: "status",
      header: "Status",
      cell: (i) => {
        const qty = canSeeStock && stock.data ? (stock.data[i.name] ?? 0) : undefined;
        const low = reorder.rows.filter((r) => r.parent === i.name).some((r) => isBelowReorderLevel(r, bins.rows));
        const s = itemStockStatus(i, qty, low);
        return s && <StatusPill status={s.status} tone={s.tone} />;
      },
    },
  ];

  const addButton = canAdd && (
    <Button onClick={() => setAdding(true)}>
      <Plus /> Add item
    </Button>
  );

  return (
    <Page>
      <PageHeader title="Items" description="Products and services" actions={addButton || undefined} />

      <div className="space-y-4">
        <StatusTabs
          label="Kind of item"
          tabs={TABS.map((t, n) => ({ value: t.value, label: t.label, count: counts[n] }))}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setPage(1);
          }}
        />

        <FilterBar>
          <SearchInput
            aria-label="Search items"
            placeholder="Item name, code or HSN/SAC"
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
            title="Could not load items"
            action={
              <Button size="sm" variant="secondary" onClick={() => list.refetch()}>
                Try again
              </Button>
            }
          />
        ) : (
          <DataTable
            label="Items"
            columns={columns}
            rows={list.rows}
            loading={list.isFetching}
            sort={sort}
            onSortChange={(s) => {
              setSort(s);
              setPage(1);
            }}
            onRowClick={(i) => router.push(`/stock/items/${encodeURIComponent(i.name)}`)}
            empty={
              search ? (
                <EmptyState
                  icon={<Package />}
                  title="No items match"
                  description={`Nothing found for "${search}".`}
                  action={
                    <Button variant="secondary" onClick={() => setQuery("")}>
                      Clear search
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={<Package />}
                  title="No items yet"
                  description="Add the products you sell or buy, and the services you bill for."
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

      {canAdd && <NewItemDialog open={adding} onOpenChange={setAdding} />}
    </Page>
  );
}
