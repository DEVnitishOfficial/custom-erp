import { Hammer } from "lucide-react";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Card, EmptyState, Page, PageHeader } from "@/components/brand";

import { PageSkeleton } from "../app-frame";
import { allNavPages } from "../navigation";

/*
 * A placeholder for every menu page that has no screen yet, so the whole menu
 * can be clicked through. When a real screen is added (e.g.
 * (app)/sales/invoices/page.tsx), Next.js uses it instead of this one.
 */

const PAGES = allNavPages();

export function generateStaticParams() {
  return PAGES.map((p) => ({ slug: p.href.slice(1).split("/") }));
}

export default function PlaceholderPage({ params }: PageProps<"/[...slug]">) {
  // The URL is read inside Suspense, so Next.js can prefetch the frame for
  // every link at once (instant navigation).
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Placeholder params={params} />
    </Suspense>
  );
}

async function Placeholder({ params }: { params: PageProps<"/[...slug]">["params"] }) {
  const href = `/${(await params).slug.join("/")}`;
  const page = PAGES.find((p) => p.href === href);
  if (!page) notFound();

  return (
    <Page>
      <PageHeader title={page.title} description={page.parent} />
      <Card>
        <EmptyState
          icon={<Hammer />}
          title="This screen is being built"
          description="It will follow the Lumen design. Until then, the same data is in ERPNext Desk."
        />
      </Card>
    </Page>
  );
}
