"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const EVERY_MS = 3_000;
const MAX_TRIES = 20;

/** Reloads the page's data until Paystack's webhook has arrived. */
export function RefreshUntilPaid() {
  const router = useRouter();
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (tries >= MAX_TRIES) return;
    const timer = setTimeout(() => {
      router.refresh();
      setTries(tries + 1);
    }, EVERY_MS);
    return () => clearTimeout(timer);
  }, [router, tries]);

  return (
    <p role="status" className="text-ink-3">
      {tries < MAX_TRIES
        ? "This usually takes a few seconds. Keep this page open."
        : "This is taking longer than usual. If you paid, you don’t need to pay again: your receipt will arrive by email."}
    </p>
  );
}
