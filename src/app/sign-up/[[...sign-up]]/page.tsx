import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";

import { AuthCardFallback } from "@/components/auth/auth-card-fallback";
import { AuthFrame } from "@/components/auth/AuthFrame";

export default function SignUpPage() {
  return (
    <AuthFrame>
      {/* <SignUp /> reads URL data on the client; under cacheComponents it needs
          a Suspense boundary so the rest of the page stays in the static shell. */}
      <Suspense fallback={<AuthCardFallback />}>
        <SignUp
          forceRedirectUrl="/portal/dashboard"
          fallbackRedirectUrl="/portal/dashboard"
        />
      </Suspense>
    </AuthFrame>
  );
}
