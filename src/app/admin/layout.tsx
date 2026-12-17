import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { LogoMark } from "@/components/marketing/Logo";
import { AppShell, type NavItem } from "@/components/shell/AppShell";
import { SignOut } from "@/components/shell/SignOut";
import { TEAM_ROLES } from "@/lib/team-roles";
import { canAccessSection, isAgencyUser } from "@/server/access-policy";
import { countOpenRequests } from "@/server/services/change-requests";
import { syncCurrentUser } from "@/server/services/users";

async function AgencyOnly({ children }: { children: ReactNode }) {
  const user = await syncCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Client users (no agency role) belong in the portal. Each admin page
  // must still call requireSection() for its own section.
  if (!isAgencyUser(user)) {
    redirect("/portal");
  }

  const role = user.agencyRole;
  const nav: NavItem[] = [
    ...(canAccessSection(role, "clients")
      ? [{ href: "/admin/clients", label: "Clients" }]
      : []),
    ...(canAccessSection(role, "inbox")
      ? [
          {
            href: "/admin/inbox",
            label: "Inbox",
            badge: await countOpenRequests(user),
          },
        ]
      : []),
    ...(canAccessSection(role, "orders")
      ? [{ href: "/admin/orders", label: "Service orders" }]
      : []),
    ...(canAccessSection(role, "team")
      ? [{ href: "/admin/team", label: "Team" }]
      : []),
    ...(canAccessSection(role, "settings")
      ? [{ href: "/admin/settings/prices", label: "Prices" }]
      : []),
  ];

  return (
    <AppShell
      theme="admin"
      label="Admin"
      brand={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link
            href="/admin"
            className="flex min-h-11 items-center gap-2.5 text-ink no-underline"
          >
            <LogoMark className="size-[30px]" />
            <span className="font-heading text-xl font-bold">Growlinkz</span>
          </Link>
          <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-amber-text">
            Agency admin
          </span>
        </div>
      }
      nav={nav}
      footer={
        <div className="text-[13px]">
          <p className="font-semibold break-words text-ink">{user.name}</p>
          <p className="text-muted-foreground">
            {role && TEAM_ROLES[role].label}
          </p>
          <SignOut className="text-ink-2 hover:text-ink" />
        </div>
      }
    >
      {children}
    </AppShell>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg-admin text-ink">
      {/* Reading the session needs a boundary under cacheComponents. */}
      <Suspense fallback={<p className="p-8">Loading…</p>}>
        <AgencyOnly>{children}</AgencyOnly>
      </Suspense>
    </div>
  );
}
