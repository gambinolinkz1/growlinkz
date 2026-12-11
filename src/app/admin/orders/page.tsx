import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DesignOrdersTable } from "@/components/admin/orders/DesignOrdersTable";
import { OrderFilters } from "@/components/admin/orders/OrderFilters";
import { StatusPill } from "@/components/admin/orders/StatusPill";
import { formatLagos } from "@/lib/lagos-time";
import { formatOrderNumber } from "@/lib/service-catalog";
import { orderFiltersSchema } from "@/lib/validation/order-admin";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError } from "@/server/errors";
import { listDesignOrders } from "@/server/services/card-admin";
import { listOrders } from "@/server/services/order-admin";
import { orderItemsSchema } from "@/server/services/order-email-logic";

export const metadata: Metadata = {
  title: "Service orders",
  robots: { index: false },
};

export default async function OrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  let viewer;
  try {
    viewer = await requireAdminSection("orders");
  } catch (error) {
    if (error instanceof ForbiddenError) notFound();
    throw error;
  }
  if (viewer.agencyRole === "DESIGNER") {
    return (
      <main className="mx-auto flex max-w-[1200px] flex-col gap-[18px] px-4 py-7 sm:px-8">
        <div>
          <h1 className="text-[30px] font-bold">Design orders</h1>
          <p className="mt-1 text-muted-foreground">
            Paid orders with a logo or business cards, newest first.
          </p>
        </div>
        <section className="overflow-x-auto rounded-[18px] border border-border bg-white">
          <DesignOrdersTable orders={await listDesignOrders(viewer)} />
        </section>
      </main>
    );
  }
  const filters = orderFiltersSchema.parse(await searchParams);
  const orders = await listOrders(viewer, filters);
  const filtered = Boolean(
    filters.status || filters.type || filters.service || filters.q,
  );

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-[18px] px-4 py-7 sm:px-8">
      <div>
        <h1 className="text-[30px] font-bold">Service orders</h1>
        <p className="mt-1 text-muted-foreground">
          {viewer.agencyRole === "LAWYER"
            ? "Registration orders assigned to you, newest first."
            : "Every business setup order, newest first."}
        </p>
      </div>
      <OrderFilters {...filters} />
      <section className="overflow-x-auto rounded-[18px] border border-border bg-white">
        {orders.length === 0 ? (
          <p className="p-6 text-sm text-muted-foreground">
            {filtered
              ? "No orders match these filters."
              : viewer.agencyRole === "LAWYER"
                ? "No orders are assigned to you yet."
                : "No orders yet."}
          </p>
        ) : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <caption className="sr-only">Service orders</caption>
            <thead className="bg-bg text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Order
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Customer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Names
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Services
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Lawyer
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Placed
                </th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} className="border-t border-track align-top">
                  <td className="px-4 py-3 font-semibold">
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="inline-flex min-h-11 items-center text-green hover:text-green-dark"
                    >
                      {formatOrderNumber(order.number)}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {order.customerName}
                    <span className="block text-xs text-muted-foreground">
                      {order.customerEmail}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {order.firstName}
                    <span className="block text-xs text-muted-foreground">
                      {order.backupName
                        ? `Backup: ${order.backupName}`
                        : "No registration"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {orderItemsSchema
                      .parse(order.items)
                      .map((item) => item.label)
                      .join(", ")}
                  </td>
                  <td className="px-4 py-3">
                    <StatusPill status={order.status} />
                  </td>
                  <td className="px-4 py-3">
                    {order.assignedLawyer?.name ?? (
                      <span className="text-muted-foreground">
                        Not assigned
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatLagos(order.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
