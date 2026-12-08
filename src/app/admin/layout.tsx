import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { isAgencyUser } from "@/server/access-policy";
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

  return children;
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
