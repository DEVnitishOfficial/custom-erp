/**
 * Tones: the five colour meanings used for status pills, banners, badges
 * and alerts. A screen never picks status colours itself; it picks a tone.
 *
 *   neutral  draft, not started, closed            (grey-plum)
 *   brand    in progress, needs our action, info   (rose)
 *   success  paid, completed, generated            (green)
 *   warning  partly paid, pending, due soon        (amber)
 *   danger   overdue, rejected, cancelled          (red)
 *
 * The mapping from ERPNext statuses to tones comes with <StatusPill> (step 4).
 */
export const tones = {
  neutral: {
    soft: "bg-surface-muted text-ink-soft",
    outline: "border-line bg-surface text-ink-soft",
    dot: "bg-placeholder",
  },
  brand: {
    soft: "bg-brand-tint text-brand-darker",
    outline: "border-brand-soft bg-brand-tint text-brand-darker",
    dot: "bg-brand",
  },
  success: {
    soft: "bg-success-bg text-success",
    outline: "border-success-line bg-success-bg text-success",
    dot: "bg-success",
  },
  warning: {
    soft: "bg-warning-bg text-warning",
    outline: "border-warning-line bg-warning-bg text-warning",
    dot: "bg-warning",
  },
  danger: {
    soft: "bg-danger-bg text-danger",
    outline: "border-danger-line bg-danger-bg text-danger",
    dot: "bg-danger",
  },
} as const;

export type Tone = keyof typeof tones;
