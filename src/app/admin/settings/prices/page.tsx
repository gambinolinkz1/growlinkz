import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { z } from "zod";

import { PriceRow } from "@/components/admin/PriceRow";
import { formatNaira } from "@/lib/money";
import { requireAgencyRole } from "@/server/access";
import { ForbiddenError } from "@/server/errors";
import { getPriceSettings } from "@/server/services/service-prices";

export const metadata: Metadata = { title: "Prices", robots: { index: false } };

const lagosTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

const values = z.object({
  label: z.string(),
  priceKobo: z.number(),
  active: z.boolean(),
  sortOrder: z.number(),
});
const detailSchema = z.object({
  key: z.string(),
  before: values,
  after: values,
});

/** "Price ₦35,000 → ₦40,000, switched off" */
function describeChange(detail: unknown) {
  const { before, after } = detailSchema.parse(detail);
  const changes = [
    before.label !== after.label && `renamed from “${before.label}”`,
    before.priceKobo !== after.priceKobo &&
      `price ${formatNaira(before.priceKobo)} → ${formatNaira(after.priceKobo)}`,
    before.active !== after.active &&
      (after.active ? "switched on" : "switched off"),
    before.sortOrder !== after.sortOrder &&
      `order ${before.sortOrder} → ${after.sortOrder}`,
  ].filter(Boolean);
  return `${after.label}: ${changes.join(", ") || "confirmed, no changes"}`;
}

export default async function PricesPage() {
  try {
    await requireAgencyRole("OWNER");
  } catch (error) {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  }
  const { prices, changes } = await getPriceSettings();

  return (
    <main className="mx-auto flex max-w-[1000px] flex-col gap-[18px] px-6 py-7">
      <div>
        <h1 className="text-[30px] font-bold">Prices</h1>
        <p className="mt-1 text-muted-foreground">
          What customers pay on the order page. Include CAC’s own fees. Orders
          already placed keep their price.
        </p>
      </div>
      <section className="overflow-hidden rounded-[18px] border border-border bg-white">
        <h2 className="px-5 py-4 text-[19px] font-bold">Services</h2>
        {prices.map((price) => (
          <PriceRow
            // New values after a save reset the row's inputs.
            key={`${price.key}-${price.updatedAt.getTime()}`}
            price={{
              key: price.key,
              label: price.label,
              naira: String(price.priceKobo / 100),
              active: price.active,
              sortOrder: price.sortOrder,
              changedBy: price.updatedBy
                ? `Last saved by ${price.updatedBy.name}, ${lagosTime.format(price.updatedAt)}`
                : null,
            }}
          />
        ))}
      </section>
      <section className="rounded-[18px] border border-border bg-white p-5">
        <h2 className="mb-2 text-[19px] font-bold">Recent changes</h2>
        {changes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No changes yet.</p>
        ) : (
          <ul className="flex flex-col gap-2 text-sm">
            {changes.map((change) => (
              <li key={change.id}>
                {describeChange(change.detail)}
                <span className="block text-xs text-muted-foreground">
                  {change.actor?.name ?? "Deleted user"} ·{" "}
                  {lagosTime.format(change.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
