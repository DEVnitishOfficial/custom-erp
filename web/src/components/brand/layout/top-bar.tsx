"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import * as React from "react";

import { cn } from "@/lib/cn";

import { fieldState, focusRing, layer, motion } from "../tokens/interaction";
import { SidebarTrigger } from "./app-shell";

/* ── TopBar ─────────────────────────────────────────────────────────────── */

/**
 * The white bar above every page: breadcrumb on the left, search and
 * buttons on the right. It sticks to the top while the page scrolls, and
 * shows the menu button on small screens.
 *
 *   <TopBar breadcrumb={<Breadcrumb items={[{ label: "Sales", href: "/sales" }, { label: "Invoices" }]} />}>
 *     <TopBarSearch onOpen={openSearch} />
 *     <Button variant="secondary" size="icon" aria-label="Notifications"><Bell /></Button>
 *   </TopBar>
 */
function TopBar({
  breadcrumb,
  children,
  className,
}: {
  breadcrumb?: React.ReactNode;
  /** Search and buttons on the right. */
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      data-slot="top-bar"
      className={cn(
        "sticky top-0 flex min-h-(--topbar-height) items-center gap-3 border-b border-line-soft bg-surface px-4 py-2 sm:px-7",
        layer.sidebar,
        className,
      )}
    >
      <SidebarTrigger />
      <div className="min-w-0 flex-1">{breadcrumb}</div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
}

/* ── TopBarSearch ───────────────────────────────────────────────────────── */

const subscribeNothing = () => () => {};

/** "⌘" on a Mac, "Ctrl" elsewhere. The server (and first render) says "Ctrl". */
function useModifierKey(): string {
  return React.useSyncExternalStore(
    subscribeNothing,
    () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );
}

/**
 * Lumen's "Search or jump to" box. It is a button that opens the search
 * (a command palette, built with the screens); Ctrl+K or ⌘K opens it from
 * anywhere. On phones it shrinks to an icon.
 */
function TopBarSearch({
  onOpen,
  placeholder = "Search or jump to",
  className,
}: {
  onOpen: () => void;
  placeholder?: string;
  className?: string;
}) {
  const modifier = useModifierKey();

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpen]);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={placeholder}
      aria-keyshortcuts="Control+K Meta+K"
      className={cn(
        "flex h-10 items-center gap-2 rounded-input px-2.5 text-body text-subtle",
        fieldState.base,
        fieldState.hover,
        motion.fast,
        focusRing.field,
        "w-10 justify-center sm:w-70 sm:max-w-full sm:justify-start",
        "[&_svg]:size-4 [&_svg]:shrink-0",
        className,
      )}
    >
      <Search aria-hidden="true" />
      <span className="hidden flex-1 truncate text-left sm:block">{placeholder}</span>
      <kbd className="hidden rounded-check border border-line-soft bg-surface-raised px-1.5 font-sans text-caption text-subtle sm:block">
        {modifier} K
      </kbd>
    </button>
  );
}

/* ── Breadcrumb ─────────────────────────────────────────────────────────── */

type Crumb = { label: string; href?: string };

/**
 * Where the page sits: Sales / Invoices / SINV-26-00012. The last item is
 * the current page. On phones only the last item is shown.
 */
function Breadcrumb({ items, className }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={cn("min-w-0", className)}>
      <ol className="flex min-w-0 items-center gap-1.5 text-body">
        {items.map((item, i) => {
          const last = i === items.length - 1;
          if (last) {
            return (
              <li key={`${i}-${item.label}`} className="min-w-0">
                <span aria-current="page" className="block truncate font-semibold text-ink">
                  {item.label}
                </span>
              </li>
            );
          }
          return (
            <li key={`${i}-${item.label}`} className="hidden shrink-0 items-center gap-1.5 sm:flex">
              {item.href ? (
                <Link
                  href={item.href}
                  className={cn("rounded-check text-subtle hover:text-ink", motion.fast, focusRing.default)}
                >
                  {item.label}
                </Link>
              ) : (
                <span className="text-subtle">{item.label}</span>
              )}
              <span aria-hidden="true" className="text-placeholder">
                /
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export { Breadcrumb, type Crumb, TopBar, TopBarSearch };
