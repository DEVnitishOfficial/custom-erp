/**
 * Text styles: each name is one complete Tailwind class string (size, line
 * height, weight, colour). Use them through <Text variant="..."> (step 2) or
 * directly: cn(typography["page-title"], className).
 *
 * Sizes and line heights come from globals.css (--text-*).
 */
export const typography = {
  /** Page title, the h1 of every screen (22px bold). */
  "page-title": "text-title font-bold tracking-title text-ink",
  /** Big KPI number on dashboards (24px bold). */
  stat: "text-stat font-bold tracking-stat text-ink",
  /** Smaller KPI number, dialog title (17px bold). */
  lead: "text-lead font-bold text-ink",
  /** Card and section title (14px semibold). */
  "section-title": "text-section font-semibold text-ink",
  /** Default text and table cells (13px). */
  body: "text-body text-ink",
  /** Emphasised body text, e.g. a document number in a table (13px semibold). */
  "body-strong": "text-body font-semibold text-ink",
  /** Secondary text under a title (13px). */
  "body-muted": "text-body text-subtle",
  /** Form field label (12.5px semibold). */
  label: "text-label font-semibold text-muted",
  /** Helper and meta text (12px). */
  small: "text-small text-subtle",
  /** UPPERCASE group label, e.g. sidebar sections and table group headers (11px). */
  caps: "text-caption font-semibold uppercase tracking-caps text-subtle",
  /** Pill and badge text (11px bold). */
  caption: "text-caption font-bold",
} as const;

export type TypographyVariant = keyof typeof typography;
