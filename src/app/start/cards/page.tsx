import type { Metadata } from "next";
import { Suspense } from "react";

import { PublicCardBuilder } from "@/components/cards/PublicCardBuilder";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { SetupHeader } from "@/components/start/SetupHeader";
import { idParam } from "@/lib/logo/links";
import { getCardStart } from "@/server/services/card-drafts";

export const metadata: Metadata = {
  title: "Make your business card",
  description:
    "Add your details, pick a design and a QR code people can scan, then get print-ready business card files.",
  alternates: { canonical: "/start/cards" },
  // A saved card's link opens its contact details.
  referrer: "same-origin",
};

async function Builder({ searchParams }: PageProps<"/start/cards">) {
  const { card, design } = await searchParams;
  const start = await getCardStart({
    cardId: idParam(card),
    logoId: idParam(design),
  });
  return <PublicCardBuilder start={start} />;
}

export default function CardsPage(props: PageProps<"/start/cards">) {
  return (
    <>
      <LogoFonts />
      <SetupHeader current={5} showDone={false} />
      <main id="main" className="mx-auto max-w-[1248px] px-4 py-8 sm:px-6">
        <Suspense fallback={<p role="status">Opening the card builder…</p>}>
          <Builder {...props} />
        </Suspense>
      </main>
    </>
  );
}
