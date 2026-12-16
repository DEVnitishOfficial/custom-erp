"use client";

import {
  Bell,
  CreditCard,
  Download,
  House,
  LogOut,
  MessageCircle,
  Package,
  Percent,
  Plus,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  BarChart3,
  UserRound,
} from "lucide-react";
import { useCallback, useState } from "react";

import {
  AppShell,
  Breadcrumb,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardList,
  CardListItem,
  type Crumb,
  DescriptionList,
  DropdownMenuItem,
  DropdownMenuSeparator,
  Page,
  PageColumns,
  PageHeader,
  PageSection,
  ProgressSteps,
  Sidebar,
  type SidebarGroup,
  SidebarOrgSwitcher,
  SidebarUser,
  Stat,
  StatGrid,
  StatusPill,
  Text,
  toast,
  TopBar,
  TopBarSearch,
  TotalsPanel,
} from "@/components/brand";

/*
 * Lumen's menu. In the app this list is filtered by the user's ERPNext
 * roles before it reaches <Sidebar>. Counts are sample numbers.
 */
const NAV: SidebarGroup[] = [
  { items: [{ label: "Home", href: "/", icon: <House /> }] },
  {
    label: "Transactions",
    items: [
      {
        label: "Sales",
        href: "/sales",
        icon: <TrendingUp />,
        count: 3,
        children: [
          { label: "Overview", href: "/sales" },
          { label: "Quotations", href: "/sales/quotations" },
          { label: "Orders", href: "/sales/orders" },
          { label: "Delivery", href: "/sales/delivery" },
          { label: "Invoices", href: "/sales/invoices" },
          { label: "Customers", href: "/sales/customers" },
        ],
      },
      {
        label: "Purchases",
        href: "/buying",
        icon: <ShoppingBag />,
        children: [
          { label: "Overview", href: "/buying" },
          { label: "Requisitions", href: "/buying/requisitions" },
          { label: "Orders", href: "/buying/orders" },
          { label: "Goods receipt", href: "/buying/receipts" },
          { label: "Bills", href: "/buying/bills" },
          { label: "Suppliers", href: "/buying/suppliers" },
        ],
      },
      { label: "Inventory", href: "/stock", icon: <Package /> },
      { label: "Payments", href: "/payments", icon: <CreditCard /> },
    ],
  },
  {
    label: "Compliance",
    items: [
      { label: "GST", href: "/gst", icon: <ShieldCheck />, count: 2 },
      { label: "TDS", href: "/tds", icon: <Percent /> },
    ],
  },
  {
    label: "Workspace",
    items: [
      { label: "WhatsApp", href: "/whatsapp", icon: <MessageCircle /> },
      { label: "Reports", href: "/reports", icon: <BarChart3 /> },
      { label: "Settings", href: "/settings", icon: <Settings2 /> },
    ],
  },
];

/** Label of the open page and its parent, for the breadcrumb. */
function crumbsFor(path: string): Crumb[] {
  for (const group of NAV) {
    for (const item of group.items) {
      if (item.href === path) return [{ label: item.label }];
      const child = item.children?.find((c) => c.href === path);
      if (child) return [{ label: item.label }, { label: child.label === "Overview" ? item.label : child.label }];
    }
  }
  return [{ label: "Page" }];
}

export function ShellDemo() {
  const [path, setPath] = useState("/");
  const openSearch = useCallback(() => toast("Search opens here (command palette, built with the screens)."), []);
  const crumbs = crumbsFor(path);

  return (
    <AppShell
      sidebar={
        <Sidebar
          nav={NAV}
          currentPath={path}
          onNavigate={(href, event) => {
            // Preview only: stay on this page and pretend to navigate.
            event.preventDefault();
            setPath(href);
          }}
          header={
            <SidebarOrgSwitcher name="ABC Technologies" subtitle="Workspace">
              <DropdownMenuItem>ABC Technologies</DropdownMenuItem>
              <DropdownMenuItem>XYZ Retail Store</DropdownMenuItem>
            </SidebarOrgSwitcher>
          }
          footer={
            <SidebarUser name="Ramesh Gupta" role="Accounts Manager">
              <DropdownMenuItem>
                <UserRound /> My profile
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem tone="danger">
                <LogOut /> Log out
              </DropdownMenuItem>
            </SidebarUser>
          }
        />
      }
      topbar={
        <TopBar breadcrumb={<Breadcrumb items={[{ label: "Design system", href: "/design-system" }, ...crumbs]} />}>
          <TopBarSearch onOpen={openSearch} />
          <Button variant="secondary" size="icon" aria-label="Notifications">
            <Bell />
          </Button>
        </TopBar>
      }
    >
      {path === "/" ? <DashboardSample /> : path === "/sales/orders" ? <OrderSample /> : <BlankSample title={crumbs.at(-1)!.label} />}
    </AppShell>
  );
}

function DashboardSample() {
  return (
    <Page>
      <PageHeader
        title="Good morning, Ramesh"
        description="Sample data. Open Sales → Orders for a document page."
        actions={
          <>
            <Button variant="secondary">
              <Download /> Export
            </Button>
            <Button>
              <Plus /> New invoice
            </Button>
          </>
        }
      />
      <StatGrid>
        <Stat label="Revenue, December" value="₹12.5L" note="1–15 December" />
        <Stat label="Receivables" value="₹3.2L" note="₹1.3L past due" tone="danger" />
        <Stat label="Purchases, December" value="₹5.4L" note="1–15 December" />
        <Stat label="Payables" value="₹1.8L" note="₹64,000 due this week" tone="warning" />
      </StatGrid>
      <PageColumns
        aside={
          <Card>
            <CardHeader title="Action required" />
            <CardBody flush>
              <CardList>
                {[
                  ["IRN rejected", "SINV-26-00007 · Nova Systems", "Review"],
                  ["E-Way Bill pending", "SINV-26-00006 · Kiran Retail", "Generate"],
                  ["Invoice overdue", "SINV-26-00003 · ₹14,160", "Remind"],
                ].map(([title, meta, action]) => (
                  <CardListItem
                    key={title}
                    title={title}
                    description={meta}
                    aside={
                      <Button variant="link" size="sm">
                        {action}
                      </Button>
                    }
                  />
                ))}
              </CardList>
            </CardBody>
          </Card>
        }
      >
        <Card>
          <CardHeader title="Sales and purchases" description="Last 6 months" />
          <CardBody>
            <div className="flex h-56 items-center justify-center rounded-input bg-surface-raised">
              <Text variant="small">Chart (comes with the dashboard screen)</Text>
            </div>
          </CardBody>
        </Card>
      </PageColumns>
    </Page>
  );
}

function OrderSample() {
  return (
    <Page>
      <PageHeader
        title="SAL-ORD-2026-00014"
        status={<StatusPill status="To Deliver and Bill" />}
        description="Sharma Traders · sample data"
        actions={<Button>Create delivery</Button>}
      />
      <Card>
        <CardHeader title="Progress" />
        <CardBody>
          <ProgressSteps label="Order progress" steps={["Quoted", "Confirmed", "Delivered", "Invoiced", "Paid"]} current={2} />
        </CardBody>
      </Card>
      <PageColumns
        stickyAside
        aside={
          <Card>
            <CardHeader title="Totals" />
            <CardBody>
              <TotalsPanel
                rows={[
                  { label: "Taxable value", value: 50000 },
                  { label: "CGST 9%", value: 4500 },
                  { label: "SGST 9%", value: 4500 },
                  { label: "Grand total", value: 59000, emphasis: true },
                ]}
              />
            </CardBody>
          </Card>
        }
      >
        <Card>
          <CardHeader title="Details" />
          <CardBody>
            <DescriptionList
              items={[
                { label: "Customer", value: "Sharma Traders" },
                { label: "Order date", value: "10-12-2026" },
                { label: "Delivery by", value: "20-12-2026" },
                { label: "Place of supply", value: "07-Delhi" },
                { label: "Customer GSTIN", value: "07ABCCA1234A1ZI" },
                { label: "Price list", value: "Standard Selling" },
              ]}
            />
          </CardBody>
        </Card>
        <PageSection title="Items" description="The items table of the Data section goes here.">
          <Card>
            <CardBody>
              <Text variant="body-muted">2 items · 50 Nos</Text>
            </CardBody>
          </Card>
        </PageSection>
      </PageColumns>
    </Page>
  );
}

function BlankSample({ title }: { title: string }) {
  return (
    <Page>
      <PageHeader title={title} description="An empty page. Try Home, or Sales → Orders." />
      <Card>
        <CardBody>
          <Text variant="body-muted">Screen content goes here.</Text>
        </CardBody>
      </Card>
    </Page>
  );
}
