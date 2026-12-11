import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { ActivityList } from "@/components/admin/orders/ActivityList";
import { AssignLawyerForm } from "@/components/admin/orders/AssignLawyerForm";
import { Card } from "@/components/admin/orders/Card";
import { DocumentsList } from "@/components/admin/orders/DocumentsList";
import { NameDecisionForm } from "@/components/admin/orders/NameDecisionForm";
import {
  CustomerCard,
  NamesCard,
  PaymentCard,
} from "@/components/admin/orders/OrderInfoCards";
import { OrderCardsCard } from "@/components/admin/orders/OrderCardsCard";
import { OrderLogoCard } from "@/components/admin/orders/OrderLogoCard";
import { RefundCard } from "@/components/admin/orders/RefundCard";
import { ScumlCard } from "@/components/admin/orders/ScumlCard";
import { StatusForm } from "@/components/admin/orders/StatusForm";
import { StatusPill } from "@/components/admin/orders/StatusPill";
import { UpdateForm } from "@/components/admin/orders/UpdateForm";
import { formatLagos } from "@/lib/lagos-time";
import {
  activeName,
  bothNamesRejected,
  OWNER_ONLY_STATUSES,
  settableStatuses,
} from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { canEditOrderLogo } from "@/server/services/logo-access-logic";
import { getOrderLogo } from "@/server/services/logo-admin";
import { canEditOrderCard } from "@/server/services/card-access-logic";
import { getOrderCard } from "@/server/services/card-admin";
import type { OrderViewer } from "@/server/services/order-access-logic";
import {
  getAdminOrder,
  getOrderFormOptions,
} from "@/server/services/order-admin";

export const metadata: Metadata = {
  title: "Service order",
  robots: { index: false },
};

/** The logo page, unless the order has cards and no logo. */
async function designerPage(viewer: OrderViewer, orderId: string) {
  try {
    await getOrderLogo(viewer, orderId);
    return "logo";
  } catch (error) {
    if (error instanceof NotFoundError) return "cards";
    throw error;
  }
}

async function load(orderId: string) {
  try {
    const viewer = await requireAdminSection("orders");
    // A DESIGNER works on the designs only: no contacts, payments or documents.
    if (viewer.agencyRole === "DESIGNER") {
      const design = await designerPage(viewer, orderId);
      redirect(`/admin/orders/${orderId}/${design}`);
    }
    const [order, options] = await Promise.all([
      getAdminOrder(viewer, orderId),
      getOrderFormOptions(viewer),
    ]);
    const [logo, card] = await Promise.all([
      canEditOrderLogo(viewer, order) ? getOrderLogo(viewer, orderId) : null,
      canEditOrderCard(viewer, order) ? getOrderCard(viewer, orderId) : null,
    ]);
    return { viewer, order, options, logo, card };
  } catch (error) {
    // Unassigned orders look the same as missing ones to a lawyer.
    if (error instanceof ForbiddenError || error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }
}

export default async function OrderDetailPage({
  params,
}: PageProps<"/admin/orders/[orderId]">) {
  const { orderId } = await params;
  const { viewer, order, options, logo, card } = await load(orderId);
  const paid = order.status !== "PENDING_PAYMENT";
  const statusOptions = settableStatuses(order.items).filter(
    (status) =>
      viewer.agencyRole === "OWNER" || !OWNER_ONLY_STATUSES.includes(status),
  );

  return (
    <main className="mx-auto flex max-w-[1200px] flex-col gap-[18px] px-4 py-7 sm:px-8">
      <Link
        href="/admin/orders"
        className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-green hover:text-green-dark"
      >
        ← Service orders
      </Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-bold text-green uppercase">
            Order {formatOrderNumber(order.number)} · Placed{" "}
            {formatLagos(order.createdAt)}
          </p>
          <h1 className="text-[30px] leading-tight font-bold break-words">
            {activeName(order)}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <StatusPill status={order.status} />
          {paid && (
            <a
              href={trackerPath(order.trackingToken)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-sm font-semibold text-green hover:text-green-dark"
            >
              Customer’s tracker ↗
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
      </div>

      <div className="grid gap-[18px] lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-[18px]">
          <CustomerCard order={order} />
          {order.hasRegistration && (
            <>
              <NamesCard order={order} />
              <ScumlCard order={order} categories={options.scumlCategories} />
            </>
          )}
          <PaymentCard order={order} />
          {order.refunds && <RefundCard refunds={order.refunds} />}
          {logo && <OrderLogoCard order={logo} />}
          {card && <OrderCardsCard order={card} />}
          {order.hasRegistration && <DocumentsList order={order} />}
        </div>
        <div className="flex min-w-0 flex-col gap-[18px]">
          <Card title="Actions">
            {paid ? (
              <div className="flex flex-col gap-5">
                {order.status === "NAME_FILED" && !bothNamesRejected(order) && (
                  <NameDecisionForm
                    orderId={order.id}
                    name={activeName(order)}
                    isBackup={order.firstNameDecision === "REJECTED"}
                    backupName={order.backupName ?? "None"}
                  />
                )}
                <StatusForm
                  orderId={order.id}
                  status={order.status}
                  options={statusOptions}
                />
                {!order.hasRegistration ? (
                  <p className="text-sm text-muted-foreground">
                    No registration on this order, so it doesn’t need a lawyer.
                  </p>
                ) : order.canAssignLawyer ? (
                  <AssignLawyerForm
                    orderId={order.id}
                    current={order.assignedLawyer?.id ?? null}
                    lawyers={options.lawyers}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Assigned to {order.assignedLawyer?.name ?? "nobody"}.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Waiting for payment. Nothing to do until Paystack confirms it.
              </p>
            )}
          </Card>
          <Card title="Add a note or update">
            <UpdateForm orderId={order.id} />
          </Card>
          <Card title="Timeline">
            <ActivityList updates={order.updates} />
          </Card>
        </div>
      </div>
    </main>
  );
}
