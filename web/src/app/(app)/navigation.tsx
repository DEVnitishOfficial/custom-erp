import {
  BarChart3,
  CreditCard,
  House,
  Package,
  Percent,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import type { ReactNode } from "react";

import type { Crumb, SidebarGroup, SidebarItem, SidebarLink } from "@/components/brand";

import { REPORT_ROLES, REPORTS } from "./reports/_reports/reports";

/*
 * The app menu, in one place (Lumen's sidebar, Phase 1 modules).
 *
 * `roles`: who sees the entry, as ERPNext role names. A user sees it if they
 * have any one of them; no `roles` means everyone. A parent without its own
 * roles shows when at least one of its children shows.
 *
 * This only hides menu entries. What a user may read or change is decided by
 * Frappe on every API call (DocType permissions, User Permissions).
 *
 * WhatsApp is left out until its phase (see docs/01-overview.md).
 */

const SALES = ["Sales User", "Sales Manager", "Sales Master Manager"];
const PURCHASE = ["Purchase User", "Purchase Manager", "Purchase Master Manager"];
const STOCK = ["Stock User", "Stock Manager", "Item Manager"];
const ACCOUNTS = ["Accounts User", "Accounts Manager"];
const STOCK_LEDGER = ["Stock User", "Accounts Manager"];

type NavLink = SidebarLink & { roles?: string[] };
type NavItem = NavLink & { icon: ReactNode; children?: NavLink[] };
type NavGroup = { label?: string; items: NavItem[] };

export const APP_NAV: NavGroup[] = [
  { items: [{ label: "Home", href: "/", icon: <House /> }] },
  {
    label: "Transactions",
    items: [
      {
        label: "Sales",
        href: "/sales",
        icon: <TrendingUp />,
        children: [
          { label: "Overview", href: "/sales", roles: [...SALES, ...ACCOUNTS] },
          { label: "Quotations", href: "/sales/quotations", roles: SALES },
          { label: "Orders", href: "/sales/orders", roles: SALES },
          { label: "Delivery", href: "/sales/delivery", roles: [...SALES, ...STOCK] },
          { label: "Invoices", href: "/sales/invoices", roles: ACCOUNTS },
          { label: "Customers", href: "/sales/customers", roles: [...SALES, ...ACCOUNTS] },
        ],
      },
      {
        label: "Purchases",
        href: "/buying",
        icon: <ShoppingBag />,
        children: [
          { label: "Overview", href: "/buying", roles: [...PURCHASE, ...ACCOUNTS] },
          { label: "Requisitions", href: "/buying/requisitions", roles: [...PURCHASE, ...STOCK] },
          { label: "Orders", href: "/buying/orders", roles: PURCHASE },
          { label: "Goods receipt", href: "/buying/receipts", roles: [...PURCHASE, ...STOCK] },
          { label: "Bills", href: "/buying/bills", roles: [...PURCHASE, ...ACCOUNTS] },
          { label: "Suppliers", href: "/buying/suppliers", roles: [...PURCHASE, ...ACCOUNTS] },
        ],
      },
      {
        label: "Inventory",
        href: "/stock",
        icon: <Package />,
        children: [
          { label: "Items", href: "/stock/items", roles: STOCK },
          { label: "Warehouses", href: "/stock/warehouses", roles: STOCK },
          // The Stock Ledger report's own roles (ERPNext's Report "Stock Ledger").
          { label: "Stock ledger", href: "/stock/ledger", roles: STOCK_LEDGER },
        ],
      },
      {
        label: "Payments",
        href: "/payments",
        icon: <CreditCard />,
        children: [
          { label: "Receivables", href: "/payments/receivables", roles: ACCOUNTS },
          { label: "Payables", href: "/payments/payables", roles: ACCOUNTS },
        ],
      },
    ],
  },
  {
    label: "Compliance",
    items: [
      { label: "GST", href: "/gst", icon: <ShieldCheck />, roles: ACCOUNTS },
      { label: "TDS", href: "/tds", icon: <Percent />, roles: ACCOUNTS },
    ],
  },
  {
    label: "Workspace",
    items: [
      { label: "Reports", href: "/reports", icon: <BarChart3 />, roles: REPORT_ROLES },
      { label: "Settings", href: "/settings", icon: <Settings2 />, roles: ["System Manager"] },
    ],
  },
];

function allowed(link: NavLink, roles: Set<string>): boolean {
  return !link.roles || link.roles.some((r) => roles.has(r));
}

/** The menu this user may see, ready for <Sidebar nav>. */
export function navForRoles(userRoles: string[]): SidebarGroup[] {
  const roles = new Set(userRoles);
  return APP_NAV.map((group) => ({
    label: group.label,
    items: group.items.flatMap((item): SidebarItem[] => {
      const children = item.children?.filter((c) => allowed(c, roles)).map(({ label, href, count }) => ({ label, href, count }));
      const visible = item.children ? (children?.length ?? 0) > 0 && allowed(item, roles) : allowed(item, roles);
      if (!visible) return [];
      // A parent opens its first visible child, e.g. Sales → Invoices for an accounts user.
      return [{ label: item.label, href: children?.[0]?.href ?? item.href, icon: item.icon, count: item.count, children }];
    }),
  })).filter((group) => group.items.length > 0);
}

/** Every page of the menu (except Home), for the placeholder pages. */
export function allNavPages(): { href: string; title: string; parent?: string }[] {
  return APP_NAV.flatMap((g) => g.items).flatMap((item) =>
    item.children
      ? item.children.map((c) => ({
          href: c.href,
          title: c.label === "Overview" ? item.label : c.label,
          parent: c.label === "Overview" ? undefined : item.label,
        }))
      : item.href === "/"
        ? []
        : [{ href: item.href, title: item.label }],
  );
}

/**
 * Breadcrumb for a path, from the menu: /sales/invoices → Sales / Invoices.
 * A deeper path (a document) adds its last part: … / Invoices / SINV-26-00012.
 */
export function breadcrumbFor(path: string): Crumb[] {
  if (path === "/") return [{ label: "Home" }];
  let best: { href: string; crumbs: Crumb[] } | undefined;
  for (const item of APP_NAV.flatMap((g) => g.items)) {
    const links: [NavLink, Crumb[]][] = item.children
      ? item.children.map((c) => [
          c,
          c.label === "Overview"
            ? [{ label: item.label, href: c.href }]
            : [{ label: item.label, href: item.href }, { label: c.label, href: c.href }],
        ])
      : [[item, [{ label: item.label, href: item.href }]]];
    for (const [link, crumbs] of links) {
      const hit = link.href !== "/" && (path === link.href || path.startsWith(`${link.href}/`));
      if (hit && link.href.length > (best?.href.length ?? -1)) best = { href: link.href, crumbs };
    }
  }
  if (!best) return [{ label: "Page" }];
  const crumbs = [...best.crumbs];
  if (path !== best.href) {
    const last = decodeURIComponent(path.split("/").at(-1) ?? "");
    const report = REPORTS.find((r) => r.href === path);
    crumbs.push({ label: report?.title ?? (last === "new" ? "New" : last) });
  }
  return crumbs;
}
