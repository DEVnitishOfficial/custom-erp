"use client";

import { ScrollText, Warehouse } from "lucide-react";
import Link from "next/link";

import {
  Amount,
  Button,
  Card,
  CardBody,
  CardHeader,
  type DataColumn,
  DataTable,
  DescriptionList,
  EmptyState,
  ErrorAlert,
  Page,
  PageHeader,
  PageSection,
  Stat,
  StatGrid,
  StatusPill,
  Text,
} from "@/components/brand";
import type { DocBase, Filter } from "@/lib/frappe-docs";
import { useDocList, useDocSum } from "@/lib/queries";

import { hasAnyRole, STOCK_LEDGER_ROLES, STOCK_READ_ROLES } from "../../../_transaction/roles";
import { useSession } from "../../../app-frame";
import { type BinRow, formatQty, isBelowReorderLevel, type ItemRow, itemStockStatus, type ReorderRow } from "../../_stock/stock";

/*
 * One item: what it is (code, group, HSN/SAC, unit, GST) and where its stock is.
 * Stock per warehouse is ERPNext's Bin: in stock, reserved for sales orders, on
 * order from suppliers, and projected (what the reorder rule looks at). The
 * totals at the top are added up by the database, not here.
 */

export type ItemDoc = DocBase &
  ItemRow & {
    description: string | null;
    valuation_method: string | null;
    taxes: { item_tax_template: string }[];
    reorder_levels: ReorderRow[];
  };

export function ItemView({ item }: { item: ItemDoc }) {
  const session = useSession();
  const canSeeStock = hasAnyRole(session, STOCK_READ_ROLES) && Boolean(item.is_stock_item);
  const canSeeLedger = hasAnyRole(session, STOCK_LEDGER_ROLES) && Boolean(item.is_stock_item);

  const mine: Filter[] = [["item_code", "=", item.name]];
  const bins = useDocList<BinRow>(
    {
      doctype: "Bin",
      fields: ["name", "item_code", "warehouse", "actual_qty", "reserved_qty", "ordered_qty", "projected_qty", "stock_value"],
      filters: mine,
      orderBy: "actual_qty desc",
      pageLength: 0,
    },
    { enabled: canSeeStock, withCount: false },
  );
  const inStock = useDocSum("Bin", "actual_qty", mine, canSeeStock);
  const value = useDocSum("Bin", "stock_value", mine, canSeeStock);
  const reserved = useDocSum("Bin", "reserved_qty", mine, canSeeStock);
  const ordered = useDocSum("Bin", "ordered_qty", mine, canSeeStock);

  const levels = item.reorder_levels.map((l) => ({ ...l, parent: item.name }));
  const low = levels.some((l) => isBelowReorderLevel(l, bins.rows));
  const status = itemStockStatus(item, canSeeStock ? inStock.data : undefined, low);
  const uom = item.stock_uom;

  const columns: DataColumn<BinRow>[] = [
    {
      key: "warehouse",
      header: "Warehouse",
      cell: (b) => {
        const level = levels.find((l) => l.warehouse === b.warehouse);
        return (
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Text as="span" variant="body-strong" className="truncate">
              {b.warehouse}
            </Text>
            {level && isBelowReorderLevel(level, [b]) && <StatusPill status="Low stock" tone="warning" />}
          </div>
        );
      },
    },
    { key: "actual_qty", header: "In stock", align: "right", cell: (b) => formatQty(b.actual_qty) },
    { key: "reserved_qty", header: "Reserved", align: "right", hideOnMobile: true, cell: (b) => formatQty(b.reserved_qty) },
    { key: "ordered_qty", header: "On order", align: "right", hideOnMobile: true, cell: (b) => formatQty(b.ordered_qty) },
    { key: "projected_qty", header: "Projected", align: "right", hideOnMobile: true, cell: (b) => formatQty(b.projected_qty) },
    {
      key: "reorder",
      header: "Reorder level",
      align: "right",
      hideOnMobile: true,
      cell: (b) => {
        const level = levels.find((l) => l.warehouse === b.warehouse);
        return level ? formatQty(level.warehouse_reorder_level) : "";
      },
    },
    { key: "stock_value", header: "Value", align: "right", cell: (b) => <Amount value={b.stock_value} /> },
  ];

  const gst = item.taxes.map((t) => t.item_tax_template).join(", ");

  return (
    <Page>
      <PageHeader
        title={item.item_name}
        description={[item.name !== item.item_name && item.name, item.item_group].filter(Boolean).join(" · ")}
        status={status && <StatusPill status={status.status} tone={status.tone} />}
        actions={
          canSeeLedger && (
            <Button asChild variant="secondary">
              <Link href={`/stock/ledger?item=${encodeURIComponent(item.name)}`}>
                <ScrollText /> Stock ledger
              </Link>
            </Button>
          )
        }
      />

      {canSeeStock && (
        <StatGrid>
          <Stat
            label="In stock"
            value={`${formatQty(inStock.data ?? 0)} ${uom}`}
            note="All warehouses"
            loading={inStock.isLoading}
          />
          <Stat label="Stock value" value={<Amount value={value.data ?? 0} />} note="At valuation rate" loading={value.isLoading} />
          <Stat
            label="Reserved"
            value={`${formatQty(reserved.data ?? 0)} ${uom}`}
            note="On sales orders, not delivered"
            loading={reserved.isLoading}
          />
          <Stat
            label="On order"
            value={`${formatQty(ordered.data ?? 0)} ${uom}`}
            note="On purchase orders, not received"
            loading={ordered.isLoading}
          />
        </StatGrid>
      )}

      <Card>
        <CardHeader title="Details" />
        <CardBody>
          <DescriptionList
            items={[
              { label: "Item code", value: item.name },
              { label: "Item group", value: item.item_group ?? "" },
              { label: "HSN/SAC", value: item.gst_hsn_code || "Not set" },
              { label: "Unit", value: uom },
              { label: "Kind", value: item.is_stock_item ? "Stock item" : "Service (no stock)" },
              { label: "GST", value: gst || "From the HSN code or the tax template" },
              ...(item.is_stock_item
                ? [{ label: "Valuation", value: item.valuation_method || "Stock Settings default" }]
                : []),
            ]}
          />
          {item.description && item.description !== item.item_name && (
            <Text as="p" variant="small" className="mt-4 whitespace-pre-line">
              {/* ERPNext stores the description as HTML from its editor; show it as text. */}
              {item.description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()}
            </Text>
          )}
        </CardBody>
      </Card>

      {canSeeStock && (
        <PageSection title="Stock by warehouse" description="ERPNext's figures, updated with every stock movement">
          {bins.error ? (
            <ErrorAlert error={bins.error} title="Could not load the stock" />
          ) : (
            <DataTable
              label="Stock by warehouse"
              columns={columns}
              rows={bins.rows}
              loading={bins.isFetching}
              empty={
                <EmptyState
                  icon={<Warehouse />}
                  title="No stock yet"
                  description="Stock shows here after a goods receipt, a stock entry or a reconciliation."
                />
              }
            />
          )}
        </PageSection>
      )}
    </Page>
  );
}
