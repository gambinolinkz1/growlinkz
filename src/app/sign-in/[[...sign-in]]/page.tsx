import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

import { AuthCardFallback } from "@/components/auth/auth-card-fallback";

export default function SignInPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-6">
      {/* <SignIn /> reads URL data on the client; under cacheComponents it needs
          a Suspense boundary so the rest of the page stays in the static shell. */}
      <Suspense fallback={<AuthCardFallback />}>
        <SignIn
          forceRedirectUrl="/portal/dashboard"
          fallbackRedirectUrl="/portal/dashboard"
        />
      </Suspense>
    </main>
  );
}
