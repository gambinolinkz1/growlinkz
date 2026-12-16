import Link from "next/link";

import { StatusPill } from "@/components/admin/orders/StatusPill";
import { FileList } from "@/components/logo/FileList";
import { CARD_FILES } from "@/lib/cards/files";
import { formatLagos } from "@/lib/lagos-time";
import { LOGO_FILES } from "@/lib/logo/files";
import { formatNaira } from "@/lib/money";
import { activeName } from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import type { MyOrder } from "@/server/services/my-orders";

import { card, outlineButton } from "./styles";

export function MyOrderCard({ order }: { order: MyOrder }) {
  const tracker = trackerPath(order.trackingToken);
  const number = formatOrderNumber(order.number);
  const files = [
    ...(order.logoReady
      ? [{ title: "Logo files", files: LOGO_FILES, path: `${tracker}/logo` }]
      : []),
    ...(order.cardsReady
      ? [{ title: "Card files", files: CARD_FILES, path: `${tracker}/cards` }]
      : []),
  ];
  return (
    <article className={`${card} p-5`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold break-words">{activeName(order)}</h2>
          <p className="text-sm text-muted-foreground">
            {number} · {formatLagos(order.createdAt, "date")} ·{" "}
            {formatNaira(order.totalKobo)}
          </p>
        </div>
        <StatusPill status={order.status} />
      </div>
      <p className="mt-2 text-sm">
        {order.items.map((item) => item.label).join(", ")}
      </p>
      <Link href={tracker} className={`${outlineButton} mt-3`}>
        Track order<span className="sr-only"> {number}</span>
      </Link>
      {files.map((group) => (
        <details key={group.title} className="mt-2 border-t border-track">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-green">
            {group.title}
          </summary>
          <FileList files={group.files} basePath={group.path} />
        </details>
      ))}
    </article>
  );
}
