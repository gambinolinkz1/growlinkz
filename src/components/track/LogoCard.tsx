import Link from "next/link";

import { FileList } from "@/components/logo/FileList";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { LogoPreview } from "@/components/logo/LogoPreview";
import { LOGO_FILES } from "@/lib/logo/files";
import { whatsappUrl } from "@/components/start/whatsapp";
import { formatNaira } from "@/lib/money";
import { trackerPath } from "@/lib/tracker-link";
import type { TrackedOrder } from "@/server/services/order-tracker";

const TITLES = {
  offer: "Add a logo",
  choose: "Design your logo",
  making: "Your logo",
  ready: "Your logo",
};

/** The logo part of an order: buy one, choose one, or download the files. */
export function LogoCard({
  order,
  orderNumber,
}: {
  order: TrackedOrder;
  orderNumber: string;
}) {
  const { logo } = order;
  if (!logo) return null;
  const builder = `${trackerPath(order.token)}/logo`;
  const ready = logo.state === "ready";

  return (
    <section
      aria-labelledby="logo-heading"
      className="rounded-[18px] border border-border bg-white p-5"
    >
      <h2 id="logo-heading" className="mb-1 text-lg font-bold">
        {TITLES[logo.state]}
      </h2>
      {logo.config && (
        <>
          <LogoFonts />
          <LogoPreview
            config={logo.config}
            watermark={!ready}
            className="my-3 h-[150px] rounded-[14px] border border-border"
          />
        </>
      )}
      {(logo.state === "offer" || logo.state === "choose") && (
        <>
          <p className="text-sm text-ink-3">
            {logo.state === "choose"
              ? "Your order includes a logo. Pick an idea, make it yours, and we’ll prepare the files."
              : logo.config
                ? "Your design is saved. Pay for it to get the files without the watermark."
                : "Try ideas for your name free. You only pay if you keep one."}
            {logo.state === "offer" && (
              <strong> {formatNaira(logo.priceKobo)}</strong>
            )}
          </p>
          <Link
            href={builder}
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-5 font-semibold text-white no-underline hover:bg-ink-2"
          >
            {logo.config ? "Open your logo" : "Design your logo"}
          </Link>
        </>
      )}
      {logo.state === "making" && (
        <p className="text-sm text-ink-3">
          We’re preparing your files. They’ll show here, usually within a few
          minutes.
        </p>
      )}
      {ready && logo.downloadsEnabled && (
        <FileList files={LOGO_FILES} basePath={builder} />
      )}
      {(logo.state === "making" || ready) && (
        <a
          href={whatsappUrl(
            process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
            `Hi Growlinkz, I'd like to change the logo on order ${orderNumber}.`,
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
