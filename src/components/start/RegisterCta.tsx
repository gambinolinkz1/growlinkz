import Link from "next/link";

import { logoQuery } from "@/lib/logo/links";

import { useSavedLogo } from "./SavedLogo";
import { whatsappRegisterUrl, type RegisterRequest } from "./whatsapp";

const primary =
  "min-h-11 rounded-full bg-green px-5 py-3 font-semibold text-white no-underline hover:bg-green-dark";

/**
 * "Ready to register?" card. Opens /start/order, with WhatsApp second. It is
 * WhatsApp only for trustees (no listed price) or if the check wasn't saved.
 */
export function RegisterCta({
  withScuml,
  checkId,
  ...request
}: RegisterRequest & { withScuml: boolean; checkId: string | null }) {
  const logo = useSavedLogo();
  const whatsapp = whatsappRegisterUrl(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    request,
  );
  const canOrderOnline = checkId !== null && request.type !== "TRUSTEE";
  return (
    <article className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-border bg-white p-5">
      <div className="min-w-0">
        <h2 className="text-xl font-bold break-words">
          Ready to register {request.first}?
        </h2>
        <p className="text-sm text-muted-foreground">
          {withScuml ? "CAC + SCUML" : "CAC registration"}, handled by our
          accredited lawyer.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {canOrderOnline && (
          <Link
            href={`/start/order?${logoQuery({ check: checkId, logo })}`}
            className={primary}
          >
            Register it with us →
          </Link>
        )}
        <a
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className={
            canOrderOnline
              ? "inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
              : primary
          }
        >
          {canOrderOnline
            ? "Or order on WhatsApp"
            : "Register it on WhatsApp →"}
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
