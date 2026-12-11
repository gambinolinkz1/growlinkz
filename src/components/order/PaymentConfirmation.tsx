"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { whatsappUrl } from "@/components/start/whatsapp";
import type { PaymentState } from "@/lib/payment-state";

import {
  ConfirmationCard,
  confirmationTitle,
  ConfirmingCard,
} from "./ConfirmationCard";
import { primaryLink } from "./OrderMessage";
import { PaidCard } from "./PaidCard";
import { fetchPaymentState, pollPaymentState } from "./poll-payment-state";

const ANNOUNCE: Record<PaymentState | "slow", string> = {
  confirming: "Confirming your payment",
  slow: "Still confirming. We’ll email you.",
  paid: "Payment received",
  failed: "Payment not completed",
  review: "We’re checking your payment",
};

function StillIcon({ tone, mark }: { tone: string; mark: string }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-20 place-items-center rounded-full font-heading text-4xl font-bold ${tone}`}
    >
      {mark}
    </span>
  );
}

export function PaymentConfirmation({
  reference,
  initialState,
  orderId,
  trackerHref,
  addOn,
  saved,
  hasRegistration,
  number,
  totalKobo,
  retryHref,
}: {
  reference: string;
  initialState: PaymentState;
  orderId: string;
  trackerHref: string;
  /** Added to an earlier order, not a new order. */
  addOn: "logo" | "cards" | null;
  /** What we still have if the payment didn't go through. */
  saved: "names" | "logo" | "card";
  /** False for a logo or cards on their own. */
  hasRegistration: boolean;
  number: string;
  totalKobo: number;
  retryHref: string;
}) {
  const router = useRouter();
  const [state, setState] = useState<PaymentState | "slow">(initialState);

  useEffect(() => {
    if (initialState !== "confirming") return;
    const controller = new AbortController();
    const { signal } = controller;
    void pollPaymentState(
      () => fetchPaymentState(reference, signal),
      signal,
    ).then((next) => {
      if (!next) return;
      // The order already has its tracker, so that's where the news is.
      if (next === "paid" && addOn) router.replace(trackerHref);
      else setState(next === "confirming" ? "slow" : next);
    });
    return () => controller.abort();
  }, [initialState, addOn, reference, router, trackerHref]);

  const whatsapp = (
    <a
      href={whatsappUrl(
        process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
        `Hi Growlinkz, I have a question about my order ${number}.`,
      )}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center font-semibold text-green hover:text-green-dark"
    >
      Talk to us on WhatsApp
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );

  return (
    <>
      <p role="status" className="sr-only">
        {ANNOUNCE[state]}
      </p>
      {state === "confirming" && <ConfirmingCard />}
      {state === "paid" && (
        <PaidCard
          orderId={orderId}
          trackerHref={trackerHref}
          number={number}
          totalKobo={totalKobo}
          hasRegistration={hasRegistration}
          whatsapp={whatsapp}
        />
      )}
      {state === "slow" && (
        <ConfirmationCard
          icon={<StillIcon tone="bg-green-soft text-green-dark" mark="…" />}
        >
          <h1 className={confirmationTitle}>
            Still confirming — we’ll email you
          </h1>
          <p className="text-ink-3">
            If you paid for order {number}, you don’t need to pay again. Your
            receipt will arrive by email once it’s confirmed.
          </p>
          {whatsapp}
        </ConfirmationCard>
      )}
      {state === "failed" && (
        <ConfirmationCard
          icon={<StillIcon tone="bg-amber-soft text-amber-text" mark="!" />}
        >
          <h1 className={confirmationTitle}>Your payment didn’t go through</h1>
          <p className="text-ink-3">
            {saved === "names" ? "Your names are" : `Your ${saved} is`} saved,
            so you can try again. If money left your account, message us before
            paying again.
          </p>
          <Link
            href={retryHref}
            className={`${primaryLink} mt-2 w-full justify-center`}
          >
            Try payment again
          </Link>
          {whatsapp}
        </ConfirmationCard>
      )}
      {state === "review" && (
        <ConfirmationCard
          icon={<StillIcon tone="bg-amber-soft text-amber-text" mark="!" />}
        >
          <h1 className={confirmationTitle}>We’re checking your payment</h1>
          <p className="text-ink-3">
            We received a payment for order {number}, but something doesn’t
            match. Please don’t pay again. Our team will contact you.
          </p>
          {whatsapp}
        </ConfirmationCard>
      )}
    </>
  );
}
