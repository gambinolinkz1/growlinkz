import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { isAgencyUser } from "@/server/access-policy";
import { syncCurrentUser } from "@/server/services/users";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await syncCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  // Client users (no agency role) belong in the portal. Each admin page
  // must still call requireSection() for its own section.
  if (!isAgencyUser(user)) {
    redirect("/portal");
  }

  return children;
}
