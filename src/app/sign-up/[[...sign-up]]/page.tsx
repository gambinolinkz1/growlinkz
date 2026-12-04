import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-bg px-6">
      <SignUp
        forceRedirectUrl="/portal/dashboard"
        fallbackRedirectUrl="/portal/dashboard"
      />
    </main>
  );
}
