"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/**
 * Shows the live value of a CSS variable (for example "--color-brand" →
 * "#be3455"), read from the page, so the preview never disagrees with
 * globals.css.
 */
export function TokenValue({ name }: { name: string }) {
  const value = useSyncExternalStore(
    noSubscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => "",
  );

  return <span className="font-mono text-small text-subtle">{value || "…"}</span>;
}
