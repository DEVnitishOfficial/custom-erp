"use client";

import { Plus, ScrollText, Warehouse as WarehouseIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  Amount,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  DescriptionList,
  EmptyState,
  ErrorAlert,
  Page,
  PageHeader,
  Skeleton,
} from "@/components/brand";
import { useDocCountsBy, useDocList, useDocSumsBy } from "@/lib/queries";

import { hasAnyRole, ITEM_CREATE_ROLES, STOCK_LEDGER_ROLES, STOCK_READ_ROLES } from "../../_transaction/roles";
import { useSession } from "../../app-frame";
import { formatQty } from "../_stock/stock";
import { NewWarehouseDialog } from "./new-warehouse-dialog";

/*
 * Inventory → Warehouses (Lumen screen 27): stock by location. One card per
 * warehouse of the company (not the groups), with ERPNext's Bin figures added up
 * by the database:
 *   Items             items with stock there (Bin.actual_qty > 0)
 *   Stock value       Bin.stock_value, at valuation rate
 *   Pending dispatch  items reserved for sales orders not yet delivered (Bin.reserved_qty > 0)
 */

type WarehouseRow = {
  name: string;
  warehouse_name: string;
  parent_warehouse: string | null;
  warehouse_type: string | null;
  disabled: 0 | 1;
};

export default function WarehousesPage() {
  const session = useSession();
  const canAdd = hasAnyRole(session, ITEM_CREATE_ROLES);
  const canSeeStock = hasAnyRole(session, STOCK_READ_ROLES);
  const canSeeLedger = hasAnyRole(session, STOCK_LEDGER_ROLES);
  const [adding, setAdding] = useState(false);

  const list = useDocList<WarehouseRow>(
    {
      doctype: "Warehouse",
      fields: ["name", "warehouse_name", "parent_warehouse", "warehouse_type", "disabled"],
      filters: [
        ["is_group", "=", 0],
        ["disabled", "=", 0],
        ["company", "=", session?.company ?? ""],
      ],
      orderBy: "lft asc",
      pageLength: 0,
    },
    { enabled: Boolean(session), withCount: false },
  );
  const items = useDocCountsBy("Bin", "warehouse", [["actual_qty", ">", 0]], canSeeStock);
  const value = useDocSumsBy("Bin", "stock_value", "warehouse", [["actual_qty", "!=", 0]], canSeeStock);
  const pending = useDocCountsBy("Bin", "warehouse", [["reserved_qty", ">", 0]], canSeeStock);

  const addButton = canAdd && (
    <Button onClick={() => setAdding(true)}>
      <Plus /> Add warehouse
    </Button>
  );

  return (
    <Page>
      <PageHeader title="Warehouses" description="Stock by location" actions={addButton || undefined} />

      {list.error ? (
        <ErrorAlert
          error={list.error}
          title="Could not load warehouses"
          action={
            <Button size="sm" variant="secondary" onClick={() => list.refetch()}>
              Try again
            </Button>
          }
        />
      ) : list.isLoading || !session ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((n) => (
            <Skeleton key={n} className="h-44" />
          ))}
        </div>
      ) : list.rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<WarehouseIcon />}
            title="No warehouses yet"
            description="ERPNext makes Stores, Work In Progress and Finished Goods when a company is set up."
            action={addButton || undefined}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.rows.map((w) => (
            <Card key={w.name}>
              <CardHeader
                as="h3"
                title={w.warehouse_name}
                description={[w.warehouse_type, w.parent_warehouse].filter(Boolean).join(" · ")}
              />
              {canSeeStock && (
                <CardBody>
                  <DescriptionList
                    items={[
                      { label: "Items", value: items.data ? formatQty(items.data[w.name] ?? 0) : "…" },
                      { label: "Stock value", value: value.data ? <Amount value={value.data[w.name] ?? 0} /> : "…" },
                      { label: "Pending dispatch", value: pending.data ? formatQty(pending.data[w.name] ?? 0) : "…" },
                    ]}
                  />
                </CardBody>
              )}
              {canSeeLedger && (
                <CardFooter className="justify-start">
                  <Button asChild variant="link" size="sm">
                    <Link href={`/stock/ledger?warehouse=${encodeURIComponent(w.name)}`}>
                      <ScrollText /> Stock ledger
                    </Link>
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))}
        </div>
      )}

      {canAdd && <NewWarehouseDialog open={adding} onOpenChange={setAdding} />}
    </Page>
  );
}
