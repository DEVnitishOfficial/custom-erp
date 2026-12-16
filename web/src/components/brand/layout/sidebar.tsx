"use client";

import { ChevronsUpDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Avatar } from "../primitives/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "../primitives/dropdown-menu";
import { focusRing, motion } from "../tokens/interaction";
import { typography } from "../tokens/typography";
import { useAppShell } from "./app-shell";

/* ── Types ──────────────────────────────────────────────────────────────── */

type SidebarLink = {
  label: string;
  href: string;
  /** Small number on the right, e.g. documents waiting for action. */
  count?: number;
};

type SidebarItem = SidebarLink & {
  /** A lucide icon as an element: icon: <Home />. Elements (not components) also work from server code. */
  icon?: React.ReactNode;
  /** Sub-pages, shown under the item while one of its pages is open. */
  children?: SidebarLink[];
};

type SidebarGroup = {
  /** UPPERCASE label above the group, e.g. "Transactions". Leave out for the first group. */
  label?: string;
  items: SidebarItem[];
};

/* ── Which link is active ───────────────────────────────────────────────── */

function matches(path: string, href: string): boolean {
  if (href === "/") return path === "/";
  return path === href || path.startsWith(`${href}/`);
}

/**
 * The href of the active link: the longest href that matches the current
 * path. So on /sales/quotations/SAL-QTN-0001, "Quotations"
 * (/sales/quotations) wins over "Overview" (/sales).
 */
function findActiveHref(path: string, nav: SidebarGroup[]): string | undefined {
  let best: string | undefined;
  for (const group of nav) {
    for (const item of group.items) {
      for (const link of [item, ...(item.children ?? [])]) {
        if (matches(path, link.href) && link.href.length > (best?.length ?? -1)) best = link.href;
      }
    }
  }
  return best;
}

/* ── Sidebar ────────────────────────────────────────────────────────────── */

/**
 * The dark Lumen sidebar. The menu is data, so every screen shows the same
 * one; the active link follows the URL.
 *
 *   <Sidebar
 *     header={<SidebarOrgSwitcher name="ABC Technologies" subtitle="Workspace" />}
 *     nav={[
 *       { items: [{ label: "Home", href: "/", icon: <Home /> }] },
 *       { label: "Transactions", items: [{ label: "Sales", href: "/sales", icon: <TrendingUp />,
 *           children: [{ label: "Quotations", href: "/sales/quotations" }] }] },
 *     ]}
 *     footer={<SidebarUser name="Ramesh Gupta" role="Accounts User" />}
 *   />
 *
 * Show only what the user's ERPNext roles allow: filter `nav` before passing it.
 */
function Sidebar({
  nav,
  header,
  footer,
  currentPath,
  onNavigate,
  label = "Main menu",
  className,
}: {
  nav: SidebarGroup[];
  header?: React.ReactNode;
  footer?: React.ReactNode;
  /** Defaults to the URL path. Set it only in previews. */
  currentPath?: string;
  /** Called on every link click, before Next.js navigates. */
  onNavigate?: (href: string, event: React.MouseEvent<HTMLAnchorElement>) => void;
  label?: string;
  className?: string;
}) {
  const pathname = usePathname();
  const shell = useAppShell();
  const activeHref = findActiveHref(currentPath ?? pathname, nav);
  const labelId = React.useId();

  const handleClick = (href: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    onNavigate?.(href, event);
    shell?.setNavOpen(false);
  };

  return (
    <div
      data-slot="sidebar"
      className={cn(
        "flex h-full flex-col overflow-y-auto bg-sidebar p-3 text-lilac-200",
        "[scrollbar-color:rgb(255_255_255/0.2)_transparent]",
        className,
      )}
    >
      {header}
      <nav aria-label={label} className="flex flex-col gap-0.5">
        {nav.map((group, g) => (
          <div key={group.label ?? g} className="flex flex-col gap-0.5">
            {group.label && (
              <p id={`${labelId}-${g}`} className={cn(typography.caps, "px-2.5 pb-1.5 pt-4 text-lilac-400")}>
                {group.label}
              </p>
            )}
            <ul role="list" aria-labelledby={group.label ? `${labelId}-${g}` : undefined} className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const childActive = item.children?.some((c) => c.href === activeHref) ?? false;
                const active = item.href === activeHref || childActive;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={item.href === activeHref && !childActive ? "page" : undefined}
                      onClick={handleClick(item.href)}
                      className={cn(
                        "flex min-h-10 items-center gap-2.5 rounded-input px-2.5 text-nav",
                        "[&_svg]:size-4.5 [&_svg]:shrink-0 [&_svg]:stroke-[1.75]",
                        motion.fast,
                        focusRing.inverse,
                        active
                          ? "bg-white/11 font-semibold text-white"
                          : "font-medium text-lilac-200 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {item.icon && (
                        <span aria-hidden="true" className={cn("flex", active ? "text-brand-light" : "text-lilac-400")}>
                          {item.icon}
                        </span>
                      )}
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.count != null && <SidebarCount count={item.count} />}
                    </Link>
                    {active && item.children && item.children.length > 0 && (
                      <ul role="list" className="mt-0.5 flex flex-col">
                        {item.children.map((child) => {
                          const current = child.href === activeHref;
                          return (
                            <li key={child.href}>
                              <Link
                                href={child.href}
                                aria-current={current ? "page" : undefined}
                                onClick={handleClick(child.href)}
                                className={cn(
                                  "ml-4.75 flex min-h-8.5 items-center gap-2 border-l pl-4.5 pr-2.5 text-body",
                                  motion.fast,
                                  focusRing.inverse,
                                  current
                                    ? "border-brand-light font-semibold text-white"
                                    : "border-white/14 text-lilac-300 hover:text-white",
                                )}
                              >
                                <span className="min-w-0 flex-1 truncate">{child.label}</span>
                                {child.count != null && <SidebarCount count={child.count} />}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      {footer && <div className="mt-auto pt-4">{footer}</div>}
    </div>
  );
}

function SidebarCount({ count }: { count: number }) {
  return (
    <span className="rounded-pill bg-white/12 px-1.75 py-px text-caption font-semibold text-white">{count}</span>
  );
}

/* ── Header and footer ──────────────────────────────────────────────────── */

const sidebarButton = cn(
  "flex w-full items-center gap-2.5 rounded-nav text-left text-white",
  motion.fast,
  focusRing.inverse,
);

/**
 * The organisation (ERPNext Company) at the top of the sidebar. With
 * children it becomes a menu to switch company:
 *   <SidebarOrgSwitcher name="ABC Technologies" subtitle="Workspace">
 *     <DropdownMenuItem onSelect={...}>XYZ Retail</DropdownMenuItem>
 *   </SidebarOrgSwitcher>
 */
function SidebarOrgSwitcher({
  name,
  subtitle,
  children,
}: {
  name: string;
  subtitle?: string;
  children?: React.ReactNode;
}) {
  const body = (
    <>
      <Avatar name={name} shape="square" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-semibold">{name}</span>
        {subtitle && <span className="block truncate text-caption text-lilac-300">{subtitle}</span>}
      </span>
      {children && <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-lilac-300" />}
    </>
  );
  const box = "mb-2 min-h-12 border border-white/12 bg-white/5 px-2";

  if (!children) return <div className={cn(sidebarButton, box)}>{body}</div>;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(sidebarButton, box, "hover:bg-white/10")} aria-label={`Switch organisation, current: ${name}`}>
        {body}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-(--radix-dropdown-menu-trigger-width)">
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * The signed-in user at the bottom of the sidebar. With children it opens a
 * menu (Profile, Log out).
 */
function SidebarUser({
  name,
  role,
  src,
  children,
}: {
  name: string;
  role?: string;
  src?: string | null;
  children?: React.ReactNode;
}) {
  const body = (
    <>
      <Avatar name={name} src={src} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body font-semibold">{name}</span>
        {role && <span className="block truncate text-caption text-lilac-300">{role}</span>}
      </span>
    </>
  );

  return (
    <div className="border-t border-white/12 pt-1.5">
      {children ? (
        <DropdownMenu>
          <DropdownMenuTrigger className={cn(sidebarButton, "px-2 py-2.5 hover:bg-white/5")} aria-label={`Account menu, ${name}`}>
            {body}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width)">
            {children}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <div className={cn(sidebarButton, "px-2 py-2.5")}>{body}</div>
      )}
    </div>
  );
}

export { Sidebar, type SidebarGroup, type SidebarItem, type SidebarLink, SidebarOrgSwitcher, SidebarUser };
