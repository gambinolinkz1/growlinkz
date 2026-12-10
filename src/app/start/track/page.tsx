import type { Metadata } from "next";

import { SetupHeader } from "@/components/start/SetupHeader";
import { TrackLookupForm } from "@/components/track/TrackLookupForm";

export const metadata: Metadata = {
  title: "Find your order",
  robots: { index: false },
};

export default function FindOrderPage() {
  return (
    <>
      <SetupHeader current={3} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <section className="mx-auto flex w-full max-w-[520px] flex-col gap-3 rounded-[18px] border border-border bg-white p-6">
          <h1 className="text-[28px] leading-tight font-bold">
            Find your order
          </h1>
          <p className="text-ink-3">
            Lost your tracking link? Enter your order number and the email you
            ordered with. If they match, we’ll email the link to that address.
          </p>
          <TrackLookupForm />
        </section>
      </main>
    </>
  );
}
