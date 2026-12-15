// ============================================================================
// Brand design system: the single entry point for every screen.
//
//   import { typography, tones, focusRing } from "@/components/brand";
//
// Layers (built step by step, see docs/05-frontend.md):
//   tokens/      class maps on top of the CSS tokens in src/app/globals.css
//   primitives/  Button, Input, Dialog, Toast... (Radix-based)        step 2
//   fields/      FormField, LinkField, DateField, CurrencyField...     step 3
//   data/        DataTable, StatusPill, StatusTabs, ItemsTable...      step 4
//   layout/      AppShell, Sidebar, PageHeader, Card...                step 5
//
// Screens import from "@/components/brand" only, never from a file inside it,
// and never use raw colours or pixel sizes.
// ============================================================================

export { controlSize, fieldState, focusRing, layer, motion } from "./tokens/interaction";
export { type Tone, tones } from "./tokens/tones";
export { type TypographyVariant, typography } from "./tokens/typography";
