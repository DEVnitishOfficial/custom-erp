import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { layer, tones, typography } from "@/components/brand";
import type { Tone, TypographyVariant } from "@/components/brand";
import { cn } from "@/lib/cn";

import { DataDemo } from "./data-demo";
import { FieldsDemo } from "./fields-demo";
import { LayoutDemo } from "./layout-demo";
import { PrimitivesDemo } from "./primitives-demo";
import { TokenValue } from "./token-value";

export const metadata: Metadata = { title: "Design system · custom-erp" };

/*
 * Every class below is written out in full on purpose: Tailwind only
 * generates classes it can find as complete words in the source code.
 */

const colourGroups: { title: string; tokens: { name: string; swatch: string; note: string }[] }[] = [
  {
    title: "Text",
    tokens: [
      { name: "ink", swatch: "bg-ink", note: "main text" },
      { name: "ink-strong", swatch: "bg-ink-strong", note: "darkest, link hover" },
      { name: "ink-soft", swatch: "bg-ink-soft", note: "neutral status text" },
      { name: "muted", swatch: "bg-muted", note: "secondary text, labels" },
      { name: "subtle", swatch: "bg-subtle", note: "hints, meta" },
      { name: "placeholder", swatch: "bg-placeholder", note: "placeholders, disabled" },
    ],
  },
  {
    title: "Lines and surfaces",
    tokens: [
      { name: "line", swatch: "bg-line", note: "input and card borders" },
      { name: "line-soft", swatch: "bg-line-soft", note: "table row dividers" },
      { name: "surface", swatch: "bg-surface", note: "cards, inputs" },
      { name: "surface-alt", swatch: "bg-surface-alt", note: "page background" },
      { name: "surface-raised", swatch: "bg-surface-raised", note: "table header" },
      { name: "surface-muted", swatch: "bg-surface-muted", note: "neutral status" },
      { name: "sidebar", swatch: "bg-sidebar", note: "app sidebar" },
    ],
  },
  {
    title: "Brand (rose)",
    tokens: [
      { name: "brand", swatch: "bg-brand", note: "primary action" },
      { name: "brand-dark", swatch: "bg-brand-dark", note: "links, hover" },
      { name: "brand-darker", swatch: "bg-brand-darker", note: "pressed" },
      { name: "brand-light", swatch: "bg-brand-light", note: "active sidebar icon" },
      { name: "brand-soft", swatch: "bg-brand-soft", note: "chips" },
      { name: "brand-tint", swatch: "bg-brand-tint", note: "selected row" },
    ],
  },
  {
    title: "Lilac",
    tokens: [
      { name: "lilac-700", swatch: "bg-lilac-700", note: "second chart series" },
      { name: "lilac-400", swatch: "bg-lilac-400", note: "sidebar icons" },
      { name: "lilac-300", swatch: "bg-lilac-300", note: "sidebar sub-items" },
      { name: "lilac-200", swatch: "bg-lilac-200", note: "sidebar items" },
    ],
  },
  {
    title: "Status",
    tokens: [
      { name: "success", swatch: "bg-success", note: "text" },
      { name: "success-bg", swatch: "bg-success-bg", note: "background" },
      { name: "success-line", swatch: "bg-success-line", note: "border" },
      { name: "warning", swatch: "bg-warning", note: "text" },
      { name: "warning-bg", swatch: "bg-warning-bg", note: "background" },
      { name: "warning-line", swatch: "bg-warning-line", note: "border" },
      { name: "danger", swatch: "bg-danger", note: "text" },
      { name: "danger-bg", swatch: "bg-danger-bg", note: "background" },
      { name: "danger-line", swatch: "bg-danger-line", note: "border" },
    ],
  },
];

const typeSamples: { variant: TypographyVariant; size: string; sample: string }[] = [
  { variant: "page-title", size: "--text-title", sample: "Sales invoices" },
  { variant: "stat", size: "--text-stat", sample: "₹3,24,500" },
  { variant: "lead", size: "--text-lead", sample: "Cancel this invoice?" },
  { variant: "section-title", size: "--text-section", sample: "Items" },
  { variant: "body-strong", size: "--text-body", sample: "SINV-26-00001" },
  { variant: "body", size: "--text-body", sample: "XYZ Retail Store, New Delhi" },
  { variant: "body-muted", size: "--text-body", sample: "Billing, payment and e-invoice status" },
  { variant: "label", size: "--text-label", sample: "Customer GSTIN" },
  { variant: "small", size: "--text-small", sample: "Due 20-12-2026 · 3 days left" },
  { variant: "caps", size: "--text-caption", sample: "Transactions" },
  { variant: "caption", size: "--text-caption", sample: "PAID" },
];

const toneSamples: { tone: Tone; label: string }[] = [
  { tone: "neutral", label: "Draft" },
  { tone: "brand", label: "To Deliver and Bill" },
  { tone: "success", label: "Paid" },
  { tone: "warning", label: "Partly Paid" },
  { tone: "danger", label: "Overdue" },
];

const radii = [
  { name: "--radius-input", cls: "rounded-input", note: "inputs, buttons" },
  { name: "--radius-nav", cls: "rounded-nav", note: "organisation switcher" },
  { name: "--radius-card", cls: "rounded-card", note: "cards, dialogs" },
  { name: "--radius-pill", cls: "rounded-pill", note: "pills, badges" },
];

const shadows = [
  { name: "--shadow-card", cls: "shadow-card", note: "cards, tables" },
  { name: "--shadow-control", cls: "shadow-control", note: "inputs, secondary buttons" },
  { name: "--shadow-primary", cls: "shadow-primary", note: "primary button" },
  { name: "--shadow-popover", cls: "shadow-popover", note: "login card, floating panels" },
  { name: "--shadow-overlay", cls: "shadow-overlay", note: "dialogs, menus" },
];

export default function DesignSystemPage() {
  // A tool for the team, not for customers: only in development.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto w-full max-w-6xl space-y-10 px-8 py-10">
      <header className="space-y-1">
        <h1 className={typography["page-title"]}>Design system</h1>
        <p className={typography["body-muted"]}>
          Lumen tokens and components. Values come from <code>src/app/globals.css</code>; class
          maps from <code>src/components/brand/tokens/</code>.
        </p>
      </header>

      <Section title="Colours" note="Use as bg-*, text-*, border-*, ring-*. Never write a hex value in a screen.">
        <div className="space-y-6">
          {colourGroups.map((group) => (
            <div key={group.title} className="space-y-2">
              <h3 className={typography.caps}>{group.title}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {group.tokens.map((t) => (
                  <div key={t.name} className="overflow-hidden rounded-input border border-line-soft bg-surface">
                    <div className={cn("h-12 border-b border-line-soft", t.swatch)} />
                    <div className="space-y-0.5 px-3 py-2">
                      <div className={typography["body-strong"]}>{t.name}</div>
                      <TokenValue name={`--color-${t.name}`} />
                      <div className={typography.small}>{t.note}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typography" note="Inter. Use the Heading and Text components, or typography[variant].">
        <div className="divide-y divide-line-soft">
          {typeSamples.map((s) => (
            <div key={s.variant} className="grid grid-cols-[160px_1fr] items-baseline gap-4 py-3">
              <div>
                <div className={typography["body-strong"]}>{s.variant}</div>
                <TokenValue name={s.size} />
              </div>
              <div className={typography[s.variant]}>{s.sample}</div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Tones" note="Status colours by meaning. ERPNext statuses map to these in <StatusPill> (step 4).">
        <div className="space-y-3">
          {(["soft", "outline"] as const).map((style) => (
            <div key={style} className="flex flex-wrap items-center gap-2">
              <span className={cn(typography.small, "w-16")}>{style}</span>
              {toneSamples.map(({ tone, label }) => (
                <span
                  key={tone}
                  className={cn(
                    typography.caption,
                    "inline-flex items-center gap-1.5 rounded-pill px-2.5 py-0.5",
                    style === "outline" && "border",
                    tones[tone][style],
                  )}
                >
                  <span className={cn("size-1.5 rounded-full", tones[tone].dot)} />
                  {label}
                </span>
              ))}
            </div>
          ))}
        </div>
      </Section>

      <div className="grid gap-10 md:grid-cols-2">
        <Section title="Corners">
          <div className="grid grid-cols-2 gap-4">
            {radii.map((r) => (
              <div key={r.name} className="space-y-2">
                <div className={cn("h-14 border border-line bg-brand-tint", r.cls)} />
                <div className={typography["body-strong"]}>{r.cls}</div>
                <TokenValue name={r.name} />
                <div className={typography.small}>{r.note}</div>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Shadows">
          <div className="grid grid-cols-2 gap-5">
            {shadows.map((s) => (
              <div key={s.name} className="space-y-2">
                <div className={cn("h-14 rounded-card bg-surface", s.cls)} />
                <div className={typography["body-strong"]}>{s.cls}</div>
                <div className={typography.small}>{s.note}</div>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <section className="space-y-4">
        <div className="space-y-0.5 px-1">
          <h2 className={typography["page-title"]}>Components</h2>
          <p className={typography["body-muted"]}>
            Press Tab to move through them and see the keyboard focus ring. A mouse click never shows it.
          </p>
        </div>
        <PrimitivesDemo />
      </section>

      <section className="space-y-4">
        <div className="space-y-0.5 px-1">
          <h2 className={typography["page-title"]}>Form fields</h2>
          <p className={typography["body-muted"]}>
            Label, field, hint or error, wired for screen readers by FormField. Log in first (/login) so the
            ERPNext searches return records.
          </p>
        </div>
        <div className="rounded-card bg-surface p-6 shadow-card">
          <FieldsDemo />
        </div>
      </section>

      <section className="space-y-4">
        <div className="space-y-0.5 px-1">
          <h2 className={typography["page-title"]}>Data</h2>
          <p className={typography["body-muted"]}>
            Lists, statuses, items tables and totals. Sample data; in real screens ERPNext filters, sorts, pages and
            calculates.
          </p>
        </div>
        <DataDemo />
      </section>

      <section className="space-y-4">
        <div className="space-y-0.5 px-1">
          <h2 className={typography["page-title"]}>Layout</h2>
          <p className={typography["body-muted"]}>
            The frame of every screen. Open the two full-page previews to try the sidebar, the top bar and the
            mobile drawer (make the window narrow).
          </p>
        </div>
        <LayoutDemo />
      </section>

      <Section title="Layers" note="Stacking order for anything that floats. Never write a raw z-index.">
        <div className="flex flex-wrap gap-2">
          {Object.entries(layer).map(([name, cls]) => (
            <span key={name} className="rounded-input border border-line-soft bg-surface px-3 py-1.5">
              <span className={typography["body-strong"]}>{name}</span>{" "}
              <span className="font-mono text-small text-subtle">{cls}</span>
            </span>
          ))}
        </div>
      </Section>
    </main>
  );
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-card bg-surface p-6 shadow-card">
      <div className="space-y-0.5">
        <h2 className={typography["section-title"]}>{title}</h2>
        {note && <p className={typography.small}>{note}</p>}
      </div>
      {children}
    </section>
  );
}
