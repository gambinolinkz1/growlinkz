"use client";

import { SignOutButton } from "@clerk/nextjs";

export function SignOut({ className }: { className?: string }) {
  return (
    <SignOutButton redirectUrl="/">
      <button
        type="button"
        className={`min-h-11 cursor-pointer text-sm font-semibold ${className ?? ""}`}
      >
        Sign out
      </button>
    </SignOutButton>
  );
}
