import { whatsappRegisterUrl, type RegisterRequest } from "./whatsapp";

/** "Ready to register?" card; opens WhatsApp until /start/order exists. */
export function RegisterCta({
  withScuml,
  ...request
}: RegisterRequest & { withScuml: boolean }) {
  const href = whatsappRegisterUrl(
    process.env.NEXT_PUBLIC_WHATSAPP_NUMBER,
    request,
  );
  return (
    <article className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] border border-border bg-white p-5">
      <div className="min-w-0">
        <h2 className="text-xl font-bold break-words">
          Ready to register {request.first}?
        </h2>
        <p className="text-sm text-muted-foreground">
          {withScuml ? "CAC + SCUML" : "CAC registration"}, handled by our
          accredited lawyer. Track every step.
        </p>
      </div>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="min-h-11 rounded-full bg-green px-5 py-3 font-semibold text-white no-underline hover:bg-green-dark"
      >
        Register it with us →
      </a>
    </article>
  );
}
