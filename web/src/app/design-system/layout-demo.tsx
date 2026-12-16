import { Download, MonitorSmartphone, Plus, Wand2 } from "lucide-react";
import Link from "next/link";

import {
  Breadcrumb,
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  CardList,
  CardListItem,
  DescriptionList,
  PageHeader,
  ProgressSteps,
  Stat,
  StatGrid,
  StatusPill,
} from "@/components/brand";

/** The layout pieces in place; the two frames open as full pages. */
export function LayoutDemo() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary">
          <Link href="/design-system/shell">
            <MonitorSmartphone /> Open the app shell
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/design-system/setup">
            <Wand2 /> Open the setup wizard frame
          </Link>
        </Button>
      </div>

      <div className="space-y-5 rounded-card border border-dashed border-line bg-surface-alt p-5">
        <Breadcrumb items={[{ label: "Sales", href: "/design-system" }, { label: "Invoices", href: "/design-system" }, { label: "SINV-26-00006" }]} />
        <PageHeader
          title="SINV-26-00006"
          status={<StatusPill status="Partly Paid" />}
          description="Kiran Retail · sample data"
          actions={
            <>
              <Button variant="secondary">
                <Download /> Download PDF
              </Button>
              <Button>
                <Plus /> Record payment
              </Button>
            </>
          }
        />
        <StatGrid>
          <Stat label="Receivables" value="₹3.2L" note="₹1.3L past due" tone="danger" />
          <Stat label="Payables" value="₹1.8L" note="₹64,000 due this week" tone="warning" />
          <Stat label="Collected, December" value="₹8.9L" note="12% more than November" tone="success" />
          <Stat label="Loading" value="" loading />
        </StatGrid>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader title="Details" description="DescriptionList" />
            <CardBody>
              <DescriptionList
                items={[
                  { label: "Billed to", value: "Kiran Retail" },
                  { label: "Invoice date", value: "02-12-2026" },
                  { label: "Due date", value: "17-12-2026" },
                  { label: "GSTIN", value: "07XYZCR5678B1ZQ" },
                ]}
              />
            </CardBody>
            <CardFooter>
              <Button variant="secondary">Cancel</Button>
              <Button>Save</Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader title="Action required" actions={<Button variant="link" size="sm">View all</Button>} />
            <CardBody flush>
              <CardList>
                <CardListItem title="IRN rejected" description="SINV-26-00007 · Nova Systems" aside={<Button variant="link" size="sm">Review</Button>} />
                <CardListItem title="E-Way Bill pending" description="SINV-26-00006 · Kiran Retail" aside={<Button variant="link" size="sm">Generate</Button>} />
                <CardListItem title="Payment received" description="SINV-26-00010 · Sharma Traders" aside="₹9,440.00" />
              </CardList>
            </CardBody>
          </Card>
        </div>
        <Card>
          <CardHeader title="SAL-ORD-2026-00014 · Sharma Traders" description="ProgressSteps" />
          <CardBody>
            <ProgressSteps label="Order progress" steps={["Quoted", "Confirmed", "Delivered", "Invoiced", "Paid"]} current={2} />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
