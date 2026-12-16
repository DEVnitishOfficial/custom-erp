"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button, ErrorAlert, Page } from "@/components/brand";
import type { DocBase } from "@/lib/frappe-docs";
import { useDoc } from "@/lib/queries";

import { PageSkeleton, useSession } from "../../app-frame";

/**
 * Loads one document for its form page, with the skeleton while it (and the
 * session) loads, and ERPNext's error (not found, no permission) with a way back.
 *
 *   <DocumentLoader doctype="Sales Order" name={name} back={{ href: "/sales/orders", label: "Orders" }}>
 *     {(order) => <SalesOrderForm initial={order} />}
 *   </DocumentLoader>
 */
export function DocumentLoader<D extends DocBase>({
  doctype,
  name,
  back,
  children,
}: {
  doctype: string;
  name: string;
  back: { href: string; label: string };
  children: (doc: D) => ReactNode;
}) {
  const query = useDoc<D>(doctype, name);
  // Forms may POST as soon as they open (prepareOnLoad); that needs the session's CSRF token.
  const session = useSession();

  if (query.error) {
    return (
      <Page>
        <ErrorAlert
          error={query.error}
          title={`Could not open ${name}`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href={back.href}>
                <ArrowLeft /> {back.label}
              </Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!query.data || !session) return <PageSkeleton />;
  return children(query.data);
}
