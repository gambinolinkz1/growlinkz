import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { LogoMark } from "@/components/marketing/Logo";
import { ClientCard } from "@/components/portal/ClientCard";
import { AppShell } from "@/components/shell/AppShell";
import { SignOut } from "@/components/shell/SignOut";
import { whatsappUrl } from "@/components/start/whatsapp";
import { canViewPortalPage, type PortalPage } from "@/server/access-policy";
import { getPortalContext } from "@/server/services/portal";

const NAV: { page: PortalPage; label: string }[] = [
  { page: "dashboard", label: "Overview" },
  { page: "leads", label: "Leads" },
  { page: "content", label: "Content & approvals" },
  { page: "ads", label: "Ads" },
  { page: "website", label: "Website" },
  { page: "reports", label: "Reports" },
  { page: "connect", label: "Connected accounts" },
  { page: "billing", label: "Billing" },
];

export default async function ClientPortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const context = await getPortalContext();
  if (!context?.client) redirect("/portal");
  const { user, isTeam, client, clients } = context;

  return (
    <AppShell
      theme="portal"
      label="Portal"
      brand={
        <Link
          href="/portal/dashboard"
          className="flex min-h-11 items-center gap-2.5 text-white no-underline"
        >
          <LogoMark className="size-[30px]" />
          <span className="font-heading text-xl font-bold">Growlinkz</span>
        </Link>
      }
      intro={
        <ClientCard
          client={client}
          others={clients.filter(({ id }) => id !== client.id)}
        />
      }
      nav={NAV.filter(({ page }) =>
        canViewPortalPage(user.agencyRole, page),
      ).map(({ page, label }) => ({ href: `/portal/${page}`, label }))}
      footer={
        <div className="text-[13px]">
          Your account manager
          <br />
          <span className="font-semibold text-white">
            {client.assignments[0]?.user.name ?? "The Growlinkz team"}
          </span>{" "}
          ·{" "}
          <a
            href={whatsappUrl(
              process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
              `Hi Growlinkz, this is ${client.name}.`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-6 items-center text-lime hover:text-white"
          >
            WhatsApp
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <SignOut className="mt-1 block text-on-dark-muted hover:text-white" />
        </div>
      }
    >
      {isTeam && (
        <p className="flex flex-wrap items-center justify-between gap-x-4 bg-amber-soft px-4 py-1 text-sm text-amber-text sm:px-8">
          You’re viewing {client.name}’s portal as the Growlinkz team.
          <Link
            href={`/admin/clients/${client.id}`}
            className="inline-flex min-h-11 items-center font-semibold text-amber-text underline"
          >
            Back to admin
          </Link>
        </p>
      )}
      {children}
    </AppShell>
  );
}
