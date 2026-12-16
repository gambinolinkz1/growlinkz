import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { canAccessSection } from "@/server/access-policy";
import { syncCurrentUser } from "@/server/services/users";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/** Sends each role to the first section they can use. */
export default async function AdminPage() {
  const role = (await syncCurrentUser())?.agencyRole ?? null;
  if (canAccessSection(role, "clients")) redirect("/admin/clients");
  if (canAccessSection(role, "orders")) redirect("/admin/orders");
  return (
    <main className="px-4 py-7 sm:px-8">
      <h1 className="text-[30px] font-bold">Welcome</h1>
      <p className="mt-1 text-muted-foreground">
        The content studio and calendar aren’t built yet. There’s nothing for
        you to do here for now.
      </p>
    </main>
  );
}
