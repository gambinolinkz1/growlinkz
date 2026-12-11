import Link from "next/link";

import { CardSide } from "@/components/cards/CardPreview";
import { FileList } from "@/components/logo/FileList";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { CARD_FILES } from "@/lib/cards/files";
import type { OrderCard } from "@/server/services/card-admin";
import { cardQr } from "@/server/services/card-render";

import { Card } from "./Card";

const STATUS = {
  DRAFT: "Waiting for its files.",
  PAID: "Waiting for its files.",
  DELIVERED: "Delivered.",
};

export function OrderCardsCard({ order }: { order: OrderCard }) {
  const { card } = order;
  const config = card?.config;
  const base = `/admin/orders/${order.id}/cards`;
  return (
    <Card
      title="Business card"
      action={
        <Link
          href={base}
          className="inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
        >
          Open the card editor
        </Link>
      }
    >
      <p className="text-sm text-muted-foreground">
        {card
          ? `Version ${card.version}. ${STATUS[card.status]}`
          : "The customer hasn’t made a card yet."}
      </p>
      {config && (
        <div className="my-3 grid gap-2.5 sm:grid-cols-2">
          <LogoFonts />
          {(["front", "back"] as const).map((side) => (
            <CardSide
              key={side}
              side={side}
              config={config}
              code={cardQr(config)}
              watermark={false}
              className="rounded-lg border border-border"
            />
          ))}
        </div>
      )}
      {card?.status === "DELIVERED" && (
        <FileList files={CARD_FILES} basePath={base} />
      )}
    </Card>
  );
}
