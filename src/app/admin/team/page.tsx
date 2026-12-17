import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Card } from "@/components/admin/orders/Card";
import { InviteForm } from "@/components/admin/team/InviteForm";
import { PendingInvites } from "@/components/admin/team/PendingInvites";
import { TeamTable } from "@/components/admin/team/TeamTable";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError } from "@/server/errors";
import { getTeamPage } from "@/server/services/team";

export const metadata: Metadata = { title: "Team", robots: { index: false } };

async function owner() {
  try {
    return await requireAdminSection("team");
  } catch (error) {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  }
}

export default async function TeamPage() {
  const viewer = await owner();
  const team = await getTeamPage(viewer.id);

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-[18px] px-4 py-7 sm:px-8">
      <div>
        <h1 className="text-[30px] leading-tight font-bold">Team</h1>
        <p className="mt-1 text-muted-foreground">
          Who does what. Every change here is recorded.
        </p>
      </div>
      <section className="overflow-hidden rounded-[18px] border border-border bg-white">
        <h2 className="px-5 pt-5 pb-3 text-lg font-bold">Team members</h2>
        <TeamTable team={team} />
      </section>
      <div className="grid gap-[18px] lg:grid-cols-2">
        <Card title="Invite someone">
          <InviteForm />
        </Card>
        <Card title="Open invitations">
          <PendingInvites invites={team.invites} />
        </Card>
      </div>
    </main>
  );
}
