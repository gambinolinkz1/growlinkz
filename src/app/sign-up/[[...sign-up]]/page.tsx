import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

import { LegalLinks } from "@/components/legal/LegalLinks";
import { AuthCardFallback } from "@/components/auth/auth-card-fallback";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg px-6 py-10">
      {/* <SignUp /> reads URL data on the client; under cacheComponents it needs
          a Suspense boundary so the rest of the page stays in the static shell. */}
      <Suspense fallback={<AuthCardFallback />}>
        <SignUp
          forceRedirectUrl="/portal/dashboard"
          fallbackRedirectUrl="/portal/dashboard"
        />
      </Suspense>
      <LegalLinks className="text-center" />
    </main>
  );
}
