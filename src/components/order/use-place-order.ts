"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { submitOrder, type PlaceOrderState } from "@/app/_actions/place-order";

/** Saves the order, then leaves for Paystack or shows what to fix. */
export function usePlaceOrder(
  submit: (input: unknown) => Promise<PlaceOrderState> = submitOrder,
) {
  const router = useRouter();
  const [state, setState] = useState<PlaceOrderState | null>(null);
  const [sending, startSending] = useTransition();

  function place(input: Record<string, unknown>) {
    startSending(async () => {
      const next = await submit(input);
      setState(next);
      if (next.status === "redirect") window.location.assign(next.url);
      // Prices may have changed since the page loaded.
      else if (!next.fieldErrors) router.refresh();
    });
  }

  return {
    error: state?.status === "error" ? state : null,
    paying: sending || state?.status === "redirect",
    place,
  };
}
