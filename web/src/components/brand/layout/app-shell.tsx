"use client";

import { Menu } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import * as React from "react";

import { cn } from "@/lib/cn";

import { Button } from "../primitives/button";
import { overlayClasses } from "../primitives/dialog";
import { focusRing, layer } from "../tokens/interaction";

/**
 * The frame of every signed-in screen (Lumen): the dark sidebar on the left,
 * the top bar and the page on the right.
 *
 *   <AppShell sidebar={<AppSidebar />} topbar={<TopBar breadcrumb={...} />}>
 *     <Page>...</Page>
 *   </AppShell>
 *
 * - Desktop (lg, 1024px and up): the sidebar stays in place while the page
 *   scrolls; the top bar sticks to the top.
 * - Smaller screens: the sidebar is hidden and opens as a drawer from the
 *   menu button in the top bar. It closes on Escape, on the backdrop, and
 *   when a link in it is clicked.
 * - A "Skip to content" link is the first Tab stop, for keyboard users.
 */

type AppShellContextValue = { navOpen: boolean; setNavOpen: (open: boolean) => void };

const AppShellContext = React.createContext<AppShellContextValue | null>(null);

/** The shell's drawer state, or null outside an AppShell. */
function useAppShell() {
  return React.useContext(AppShellContext);
}

const DESKTOP_QUERY = "(min-width: 64rem)"; // Tailwind's lg

function AppShell({
  sidebar,
  topbar,
  children,
  className,
}: {
  sidebar: React.ReactNode;
  topbar?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [navOpen, setNavOpen] = React.useState(false);
  const context = React.useMemo(() => ({ navOpen, setNavOpen }), [navOpen]);

  // If the window grows to desktop size while the drawer is open, close it:
  // the sidebar is visible again, and the drawer would keep trapping focus.
  React.useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = (e: MediaQueryListEvent) => e.matches && setNavOpen(false);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return (
    <AppShellContext value={context}>
      <div data-slot="app-shell" className={cn("flex min-h-dvh w-full bg-surface-alt", className)}>
        <a
          href="#main-content"
          className={cn(
            "sr-only rounded-input bg-surface px-3 py-2 text-body font-semibold text-ink shadow-overlay",
            "focus:not-sr-only focus:fixed focus:left-3 focus:top-3",
            focusRing.default,
            layer.toast,
          )}
        >
          Skip to content
        </a>

        <div className={cn("sticky top-0 hidden h-dvh w-(--sidebar-width) shrink-0 lg:block", layer.sidebar)}>
          {sidebar}
        </div>

        <DialogPrimitive.Root open={navOpen} onOpenChange={setNavOpen}>
          <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className={cn(overlayClasses, "lg:hidden")} />
            <DialogPrimitive.Content
              data-slot="app-shell-drawer"
              aria-describedby={undefined}
              className={cn(
                "fixed inset-y-0 left-0 w-(--sidebar-width) max-w-[85vw] shadow-overlay outline-none lg:hidden",
                "data-[state=open]:animate-drawer-in data-[state=closed]:animate-drawer-out",
                layer.modal,
              )}
            >
              <DialogPrimitive.Title className="sr-only">Main menu</DialogPrimitive.Title>
              {sidebar}
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        </DialogPrimitive.Root>

        <div className="flex min-w-0 flex-1 flex-col">
          {topbar}
          <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
        </div>
      </div>
    </AppShellContext>
  );
}

/** The menu button that opens the sidebar drawer. Shown below lg only; TopBar includes it. */
function SidebarTrigger({ className }: { className?: string }) {
  const shell = useAppShell();
  if (!shell) return null;
  return (
    <Button
      variant="secondary"
      size="icon"
      aria-label="Open main menu"
      aria-expanded={shell.navOpen}
      className={cn("lg:hidden", className)}
      onClick={() => shell.setNavOpen(true)}
    >
      <Menu />
    </Button>
  );
}

export { AppShell, SidebarTrigger, useAppShell };
