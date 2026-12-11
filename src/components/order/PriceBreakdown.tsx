import { formatNaira } from "@/lib/money";
import type { PricedOrder } from "@/lib/service-catalog";

export function PriceBreakdown({
  priced,
  paying,
  message,
  withCac = true,
}: {
  priced: PricedOrder;
  paying: boolean;
  message: string | null;
  /** Off when nothing on the order is registered. */
  withCac?: boolean;
}) {
  return (
    <section
      data-surface="dark"
      aria-label="Price breakdown"
      className="flex flex-col gap-2.5 rounded-[20px] bg-ink p-[22px] text-on-dark"
    >
      <h2 className="text-xl font-bold text-white">Price breakdown</h2>
      {priced.ok && (
        <dl className="flex flex-col">
          {priced.items.map((item) => (
            <div
              key={item.key}
              className="flex justify-between gap-3 border-b border-line-dark py-2 text-sm"
            >
              <dt>{item.label}</dt>
              <dd className="font-semibold whitespace-nowrap text-white">
                {formatNaira(item.priceKobo)}
              </dd>
            </div>
          ))}
          <div className="mt-2.5 flex items-baseline justify-between">
            <dt className="font-bold text-white">Total</dt>
            <dd
              aria-live="polite"
              className="font-heading text-[26px] font-bold text-lime"
            >
              {formatNaira(priced.totalKobo)}
            </dd>
          </div>
        </dl>
      )}
      {withCac && <p className="text-xs">CAC’s own fees are included.</p>}
      <button
        type="submit"
        disabled={paying || !priced.ok}
        className="mt-1.5 min-h-11 cursor-pointer rounded-full bg-lime p-[15px] font-bold text-ink hover:bg-green-soft disabled:cursor-wait disabled:opacity-80"
      >
        {paying ? "Opening Paystack…" : "Pay securely with Paystack"}
      </button>
      <p
        role="alert"
        className="rounded-xl bg-red-soft px-3.5 py-2.5 text-sm font-semibold text-red-text empty:hidden"
      >
        {message ?? (priced.ok ? "" : priced.problem)}
      </p>
      <p className="text-center text-xs">
        Card, bank transfer or USSD · receipt by email
      </p>
    </section>
  );
}
