import Link from "next/link";

import { formatLagos } from "@/lib/lagos-time";
import { activeName } from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import type { listLogoOrders } from "@/server/services/logo-admin";

const LOGO_STATUS = {
  DRAFT: "Files waiting",
  PAID: "Files waiting",
  DELIVERED: "Delivered",
};

/** What a DESIGNER sees instead of the full order list. */
export function LogoOrdersTable({
  orders,
}: {
  orders: Awaited<ReturnType<typeof listLogoOrders>>;
}) {
  if (orders.length === 0) {
    return (
      <p className="p-6 text-sm text-muted-foreground">No logo orders yet.</p>
    );
  }
  return (
    <table className="w-full min-w-[560px] text-left text-sm">
      <caption className="sr-only">Logo orders</caption>
      <thead className="bg-bg text-xs text-muted-foreground">
        <tr>
          {["Order", "Business", "Logo", "Placed"].map((heading) => (
            <th key={heading} scope="col" className="px-4 py-3 font-semibold">
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {orders.map((order) => (
          <tr key={order.id} className="border-t border-track align-top">
            <td className="px-4 py-3 font-semibold">
              <Link
                href={`/admin/orders/${order.id}/logo`}
                className="inline-flex min-h-11 items-center text-green hover:text-green-dark"
              >
                {formatOrderNumber(order.number)}
              </Link>
            </td>
            <td className="px-4 py-3">{activeName(order)}</td>
            <td className="px-4 py-3">
              {order.logoDesign
                ? LOGO_STATUS[order.logoDesign.status]
                : "Not chosen yet"}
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
