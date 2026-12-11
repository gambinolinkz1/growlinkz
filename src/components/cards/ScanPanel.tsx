import type { CardConfig } from "@/lib/cards/config";
import type { QrDrawing } from "@/lib/cards/layout";

const EXPECT: Record<NonNullable<CardConfig["qr"]>["type"], string> = {
  whatsapp: "It should open a WhatsApp chat with your number.",
  vcard: "It should offer to save your contact details.",
  website: "It should open your website.",
  instagram: "It should open your Instagram profile.",
};

/** The same code as on the card, big and without the watermark over it. */
export function ScanPanel({
  qr,
  code,
}: {
  qr: CardConfig["qr"];
  code: (QrDrawing & { content: string }) | null;
}) {
  if (!qr) return null;
  const size = code ? code.modules + 8 : 1;
  return (
    <section
      aria-labelledby="scan-heading"
      className="flex flex-wrap items-center gap-4 rounded-[18px] border border-border bg-white p-[18px]"
    >
      <div className="size-[168px] flex-none rounded-xl border border-border bg-white">
        {code && (
          <svg
            viewBox={`-4 -4 ${size} ${size}`}
            role="img"
            aria-label="QR code to test"
            shapeRendering="crispEdges"
            className="size-full"
          >
            <path d={code.path} fill="#000000" />
          </svg>
        )}
      </div>
      <div className="min-w-0 flex-[1_1_220px]">
        <h3 id="scan-heading" className="text-lg font-bold">
          Scan to test
        </h3>
        <p role="status" className="text-sm text-ink-3">
          {code
            ? `Point your phone’s camera at this code. ${EXPECT[qr.type]}`
            : "Your code shows here once the details it needs are filled in."}
        </p>
        {code && qr.type !== "vcard" && (
          <p className="mt-1 text-[13px] break-all text-muted-foreground">
            {code.content}
          </p>
        )}
      </div>
    </section>
  );
}
