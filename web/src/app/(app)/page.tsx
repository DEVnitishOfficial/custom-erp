"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { Card, CardBody, CardHeader, CardList, CardListItem, Page, PageHeader } from "@/components/brand";
import { formatDate } from "@/lib/format";

import { PageSkeleton, useSession } from "./app-frame";
import { navForRoles } from "./navigation";

/** Home. The real dashboard (Lumen screen 9) comes with the module screens. */
export default function HomePage() {
  const session = useSession();
  if (!session) return <PageSkeleton />;

  const modules = navForRoles(session.roles)
    .flatMap((g) => g.items)
    .filter((item) => item.href !== "/");

  return (
    <Page>
      <PageHeader
        title={`Welcome, ${session.full_name.split(" ")[0]}`}
        description={`${formatDate(session.today, "long")} · ${session.company ?? "No company yet"}`}
      />
      <Card>
        <CardHeader title="Your modules" description="What your roles give you access to." />
        <CardBody flush>
          <CardList>
            {modules.map((item) => (
              <CardListItem
                key={item.href}
                title={
                  <Link href={item.href} className="hover:text-brand-dark">
                    {item.label}
                  </Link>
                }
                description={item.children?.map((c) => c.label).join(" · ")}
                aside={<ChevronRight aria-hidden="true" className="size-4 text-subtle" />}
              />
            ))}
          </CardList>
        </CardBody>
      </Card>
    </Page>
  );
}
