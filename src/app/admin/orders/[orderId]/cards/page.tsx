import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Card } from "@/components/admin/orders/Card";
import { AdminCardEditor } from "@/components/cards/AdminCardEditor";
import { FileList } from "@/components/logo/FileList";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { CARD_FILES } from "@/lib/cards/files";
import { formatLagos } from "@/lib/lagos-time";
import { formatOrderNumber } from "@/lib/service-catalog";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { getOrderCard } from "@/server/services/card-admin";

export const metadata: Metadata = {
  title: "Order business card",
  robots: { index: false },
};

async function load(orderId: string) {
  try {
    const viewer = await requireAdminSection("orders");
    return { viewer, order: await getOrderCard(viewer, orderId) };
  } catch (error) {
    if (error instanceof ForbiddenError || error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }
}

/** The card of one order. A DESIGNER sees only what is printed on it. */
export default async function OrderCardsAdminPage({
  params,
}: PageProps<"/admin/orders/[orderId]/cards">) {
  const { orderId } = await params;
  const { viewer, order } = await load(orderId);
  const { card } = order;
  const owner = viewer.agencyRole === "OWNER";

  return (
    <main className="mx-auto flex max-w-[1248px] flex-col gap-[18px] px-4 py-7 sm:px-8">
      <LogoFonts />
      <Link
        href={owner ? `/admin/orders/${order.id}` : "/admin/orders"}
        className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-green hover:text-green-dark"
      >
        ← {owner ? `Order ${formatOrderNumber(order.number)}` : "Design orders"}
      </Link>
      <div>
        <p className="text-[13px] font-bold text-green uppercase">
          Order {formatOrderNumber(order.number)} · Business card
        </p>
        <p className="font-heading text-[30px] leading-tight font-bold break-words">
          {order.businessName}
        </p>
      </div>
      {card?.status === "DELIVERED" ? (
        <Card title={`Files, version ${card.version}`}>
          <p className="mb-2 text-sm text-muted-foreground">
            Made {formatLagos(card.updatedAt)}. The customer downloads these
            from their tracker.
          </p>
          <FileList
            files={CARD_FILES}
            basePath={`/admin/orders/${order.id}/cards`}
          />
        </Card>
      ) : (
        <p
          role="note"
          className="rounded-[14px] border border-amber bg-amber-soft px-4 py-3 text-sm text-amber-text"
        >
          {card
            ? "The files aren’t ready yet. If this lasts more than a few minutes, save the card again to retry."
            : "The customer hasn’t made a card yet. You can make one for them."}
        </p>
      )}
      <AdminCardEditor
        orderId={order.id}
        start={order.start}
        logo={order.logo}
      />
    </main>
  );
}
