import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

import { SignOut } from "@/components/shell/SignOut";
import { hasSession, syncCurrentUser } from "@/server/services/users";

export const metadata: Metadata = {
  title: "Client portal",
  robots: { index: false },
};

async function SignedInOnly({ children }: { children: ReactNode }) {
  if (await syncCurrentUser()) return children;
  // Sending them to sign in again would only bring them back here.
  if (await hasSession()) {
    return (
      <main className="mx-auto max-w-[560px] px-6 py-16">
        <h1 className="text-[30px] font-bold">Verify your email first</h1>
        <p className="my-3 text-muted-foreground">
          We only show orders and business details to a verified email address.
          Sign out, then sign in with the code we email you.
        </p>
        <SignOut className="text-green" />
      </main>
    );
  }
  redirect("/sign-in");
}

export default function PortalLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg text-[15px] text-ink">
      {/* Reading the session needs a boundary under cacheComponents. */}
      <Suspense fallback={<p className="p-8">Loading…</p>}>
        <SignedInOnly>{children}</SignedInOnly>
      </Suspense>
    </div>
  );
}
