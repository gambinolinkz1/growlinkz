import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { syncCurrentUser } from "@/server/services/users";

export default async function PortalLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await syncCurrentUser();

  if (!user) {
    redirect("/sign-in");
  }

  return children;
}
