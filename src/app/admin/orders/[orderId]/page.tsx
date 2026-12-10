import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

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
import { ScumlCard } from "@/components/admin/orders/ScumlCard";
import { StatusForm } from "@/components/admin/orders/StatusForm";
import { StatusPill } from "@/components/admin/orders/StatusPill";
import { UpdateForm } from "@/components/admin/orders/UpdateForm";
import { formatLagos } from "@/lib/lagos-time";
import {
  activeName,
  bothNamesRejected,
  OWNER_ONLY_STATUSES,
  SETTABLE_STATUSES,
} from "@/lib/order-status";
import { formatOrderNumber } from "@/lib/service-catalog";
import { trackerPath } from "@/lib/tracker-link";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import {
  getAdminOrder,
  getOrderFormOptions,
} from "@/server/services/order-admin";

export const metadata: Metadata = {
  title: "Service order",
  robots: { index: false },
};

async function load(orderId: string) {
  try {
    const viewer = await requireAdminSection("orders");
    const [order, options] = await Promise.all([
      getAdminOrder(viewer, orderId),
      getOrderFormOptions(viewer),
    ]);
    return { viewer, order, options };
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
  const { viewer, order, options } = await load(orderId);
  const paid = order.status !== "PENDING_PAYMENT";
  const statusOptions = SETTABLE_STATUSES.filter(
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
          <NamesCard order={order} />
          <ScumlCard order={order} categories={options.scumlCategories} />
          <PaymentCard order={order} />
          <DocumentsList order={order} />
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
                    backupName={order.backupName}
                  />
                )}
                <StatusForm
                  orderId={order.id}
                  status={order.status}
                  options={statusOptions}
                />
                {order.canAssignLawyer ? (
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
