"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export type NavItem = { href: string; label: string; badge?: number };

const THEMES = {
  portal: {
    aside: "bg-ink text-on-dark-link",
    item: "text-on-dark-link hover:bg-ink-soft",
    active: "bg-lime font-semibold text-ink",
    menu: "border-line-dark-strong text-white",
    footer: "border-line-dark",
  },
  admin: {
    aside:
      "border-border bg-white text-ink-2 max-[899px]:border-b min-[900px]:border-r",
    item: "text-ink-2 hover:bg-bg",
    active: "bg-ink font-semibold text-white",
    menu: "border-border-strong text-ink",
    footer: "border-border",
  },
};

/**
 * Sidebar and page. Below 900px the sidebar becomes a top bar with a menu
 * button. Hiding a link is only tidiness: pages check access themselves.
 */
export function AppShell({
  theme,
  label,
  brand,
  intro,
  nav,
  footer,
  children,
}: {
  theme: keyof typeof THEMES;
  /** Names the navigation for screen readers. */
  label: string;
  brand: ReactNode;
  intro?: ReactNode;
  nav: NavItem[];
  footer?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const style = THEMES[theme];

  return (
    <div className="flex min-h-dvh flex-col min-[900px]:flex-row">
      <aside
        data-surface={theme === "portal" ? "dark" : undefined}
        className={cn(
          "flex flex-none flex-col gap-1.5 px-4 py-4 min-[900px]:sticky min-[900px]:top-0 min-[900px]:h-dvh min-[900px]:w-60 min-[900px]:overflow-y-auto min-[900px]:py-6",
          style.aside,
        )}
      >
        <div className="flex items-center justify-between gap-3 px-2 min-[900px]:pb-4">
          {brand}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="shell-menu"
            onClick={() => setOpen(!open)}
            className={cn(
              "min-h-11 cursor-pointer rounded-full border px-4 text-sm font-semibold min-[900px]:hidden",
              style.menu,
            )}
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
        <div
          id="shell-menu"
          className={cn(
            "flex-1 flex-col gap-1.5 min-[900px]:flex",
            open ? "flex pt-3" : "hidden",
          )}
        >
          {intro}
          <nav aria-label={label} className="flex flex-col gap-1">
            {nav.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-2 rounded-[10px] px-3 no-underline",
                    active ? style.active : style.item,
                  )}
                >
                  {item.label}
                  {item.badge ? (
                    <span className="rounded-full bg-amber px-2 text-xs font-bold text-ink">
                      {item.badge}
                      <span className="sr-only"> open</span>
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
          {footer && (
            <div className={cn("mt-auto border-t px-2 pt-3.5", style.footer)}>
              {footer}
            </div>
          )}
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
