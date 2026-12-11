import Link from "next/link";

import type { LogoDesignStatus } from "@/generated/prisma/client";
import { formatLagos } from "@/lib/lagos-time";
import { activeName } from "@/lib/order-status";
import {
  formatOrderNumber,
  includesCard,
  includesLogo,
} from "@/lib/service-catalog";
import type { DesignOrder } from "@/server/services/card-admin";

const STATUS: Record<LogoDesignStatus, string> = {
  DRAFT: "Files waiting",
  PAID: "Files waiting",
  DELIVERED: "Delivered",
};

function Design({
  order,
  page,
  label,
  status,
}: {
  order: DesignOrder;
  page: "logo" | "cards";
  label: string;
  status: LogoDesignStatus | null;
}) {
  return (
    <Link
      href={`/admin/orders/${order.id}/${page}`}
      className="inline-flex min-h-11 items-center font-semibold text-green hover:text-green-dark"
    >
      {status ? STATUS[status] : "Not chosen yet"}
      <span className="sr-only">
        {` (open the ${label} of ${formatOrderNumber(order.number)})`}
      </span>
    </Link>
  );
}

/** What a DESIGNER sees instead of the full order list. */
export function DesignOrdersTable({ orders }: { orders: DesignOrder[] }) {
  if (orders.length === 0) {
    return (
      <p className="p-6 text-sm text-muted-foreground">No design orders yet.</p>
    );
  }
  return (
    <table className="w-full min-w-[640px] text-left text-sm">
      <caption className="sr-only">Design orders</caption>
      <thead className="bg-bg text-xs text-muted-foreground">
        <tr>
          {["Order", "Business", "Logo", "Cards", "Placed"].map((heading) => (
            <th key={heading} scope="col" className="px-4 py-3 font-semibold">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id} className="border-t border-track">
            <td className="px-4 py-3 font-semibold">
              {formatOrderNumber(order.number)}
            </td>
            <td className="px-4 py-3">{activeName(order)}</td>
            <td className="px-4 py-3">
              {includesLogo(order.items) ? (
                <Design
                  order={order}
                  page="logo"
                  label="logo"
                  status={order.logoStatus}
                />
              ) : (
                "—"
              )}
            </td>
            <td className="px-4 py-3">
              {includesCard(order.items) ? (
                <Design
                  order={order}
                  page="cards"
                  label="cards"
                  status={order.cardStatus}
                />
              ) : (
                "—"
              )}
            </td>
            <td className="px-4 py-3 whitespace-nowrap">
              {formatLagos(order.createdAt)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
