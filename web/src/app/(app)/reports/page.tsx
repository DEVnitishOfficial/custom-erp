"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { Button, Card, CardFooter, CardHeader, EmptyState, Page, PageHeader, PageSection } from "@/components/brand";

import { hasAnyRole } from "../_transaction/roles";
import { PageSkeleton, useSession } from "../app-frame";
import { REPORTS } from "./_reports/reports";

/**
 * Reports (Lumen screen 35): a card for each report the user's roles can open.
 * GST and TDS reports come with the GST and TDS screens.
 */
export default function ReportsPage() {
  const session = useSession();
  if (!session) return <PageSkeleton />;

  const reports = REPORTS.filter((r) => hasAnyRole(session, r.roles));
  const groups = [...new Set(reports.map((r) => r.group))];

  return (
    <Page>
      <PageHeader title="Reports" description={`The books of ${session.company}`} />
      {reports.length === 0 && (
        <Card>
          <EmptyState title="No reports for your role" description="Reports need an accounts role in ERPNext." />
        </Card>
      )}
      {groups.map((group) => (
        <PageSection key={group} title={group}>
          <div className="grid gap-4 sm:grid-cols-2">
            {reports
              .filter((r) => r.group === group)
              .map((r) => (
                <Card key={r.href}>
                  <CardHeader as="h3" title={r.title} description={r.description} className="border-b-0" />
                  <CardFooter className="justify-start">
                    <Button asChild variant="link" size="sm">
                      <Link href={r.href} aria-label={`Open ${r.title}`}>
                        Open report <ArrowRight />
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
          </div>
        </PageSection>
      ))}
    </Page>
  );
}
