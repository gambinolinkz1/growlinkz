import Link from "next/link";

import { CardSide } from "@/components/cards/CardPreview";
import { FileList } from "@/components/logo/FileList";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { whatsappUrl } from "@/components/start/whatsapp";
import { CARD_FILES } from "@/lib/cards/files";
import { formatNaira } from "@/lib/money";
import { trackerPath } from "@/lib/tracker-link";
import type { TrackedOrder } from "@/server/services/order-tracker";

const TITLES = {
  offer: "Add business cards",
  choose: "Make your business card",
  making: "Your business card",
  ready: "Your business card",
};

/** The card part of an order: buy one, make one, or download the files. */
export function CardsCard({
  order,
  orderNumber,
}: {
  order: TrackedOrder;
  orderNumber: string;
}) {
  const { cards } = order;
  if (!cards) return null;
  const { preview, state } = cards;
  const builder = `${trackerPath(order.token)}/cards`;
  const ready = state === "ready";

  return (
    <section
      aria-labelledby="cards-heading"
      className="rounded-[18px] border border-border bg-white p-5"
    >
      <h2 id="cards-heading" className="mb-1 text-lg font-bold">
        {TITLES[state]}
      </h2>
      {preview && (
        <div className="my-3 grid grid-cols-2 gap-2.5">
          <LogoFonts />
          {(["front", "back"] as const).map((side) => (
            <CardSide
              key={side}
              {...preview}
              side={side}
              watermark={!ready}
              className="rounded-lg border border-border"
            />
          ))}
        </div>
      )}
      {(state === "offer" || state === "choose") && (
        <>
          <p className="text-sm text-ink-3">
            {state === "choose"
              ? "Your order includes a business card. Add your details, pick a design, and we’ll prepare the files."
              : preview
                ? "Your card is saved. Pay for it to get the print files without the watermark."
                : "With a QR code people can scan. Try designs free; you only pay if you keep one."}
            {state === "offer" && (
              <strong> {formatNaira(cards.priceKobo)}</strong>
            )}
          </p>
          <Link
            href={builder}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 font-semibold text-white no-underline hover:bg-ink-2"
          >
            {preview ? "Open your card" : "Make your card"}
          </Link>
        </>
      )}
      {state === "making" && (
        <p className="text-sm text-ink-3">
          We’re preparing your files. They’ll show here, usually within a few
          minutes.
        </p>
      )}
      {ready && cards.downloadsEnabled && (
        <FileList files={CARD_FILES} basePath={builder} />
      )}
      {(state === "making" || ready) && (
        <a
          href={whatsappUrl(
            process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
            `Hi Growlinkz, I'd like to change the business card on order ${orderNumber}.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
        >
          Ask us to change it
          <span className="sr-only"> (opens WhatsApp in a new tab)</span>
        </a>
      )}
    </section>
  );
}
