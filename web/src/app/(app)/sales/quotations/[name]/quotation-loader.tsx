"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { Button, ErrorAlert, Page } from "@/components/brand";
import { useDoc } from "@/lib/queries";

import { PageSkeleton } from "../../../app-frame";
import { type QuotationDoc, QuotationForm } from "../quotation-form";

export function QuotationLoader({ name }: { name: string }) {
  const quotation = useDoc<QuotationDoc>("Quotation", name);

  if (quotation.error) {
    return (
      <Page>
        <ErrorAlert
          error={quotation.error}
          title={`Could not open ${name}`}
          action={
            <Button asChild size="sm" variant="secondary">
              <Link href="/sales/quotations">
                <ArrowLeft /> Quotations
              </Link>
            </Button>
          }
        />
      </Page>
    );
  }
  if (!quotation.data) return <PageSkeleton />;

  // A new `modified` (after a save elsewhere, or a reload) starts the form again from ERPNext's copy.
  return <QuotationForm key={quotation.data.modified} initial={quotation.data} />;
}
