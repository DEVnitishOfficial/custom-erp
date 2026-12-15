import type * as React from "react";

import { cn } from "@/lib/cn";

import { type TypographyVariant, typography } from "../tokens/typography";

type HeadingTag = "h1" | "h2" | "h3" | "h4";

const headingDefault: Record<HeadingTag, TypographyVariant> = {
  h1: "page-title",
  h2: "section-title",
  h3: "section-title",
  h4: "body-strong",
};

/**
 * A heading with the right Lumen style for its level. Choose the tag for the
 * page structure, and `variant` only when the look must differ.
 *   <Heading as="h1">Sales invoices</Heading>
 */
function Heading({
  as: Tag = "h2",
  variant,
  className,
  ...props
}: React.ComponentProps<"h2"> & { as?: HeadingTag; variant?: TypographyVariant }) {
  return <Tag className={cn(typography[variant ?? headingDefault[Tag]], className)} {...props} />;
}

/**
 * Any non-heading text.
 *   <Text variant="small">Due in 3 days</Text>
 */
function Text({
  as: Tag = "p",
  variant = "body",
  className,
  ...props
}: React.ComponentProps<"p"> & { as?: "p" | "span" | "div"; variant?: TypographyVariant }) {
  return <Tag className={cn(typography[variant], className)} {...props} />;
}

export { Heading, Text };
