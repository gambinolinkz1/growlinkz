import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Card } from "@/components/admin/orders/Card";
import { AdminLogoEditor } from "@/components/logo/AdminLogoEditor";
import { FileList } from "@/components/logo/FileList";
import { LogoFonts } from "@/components/logo/LogoFonts";
import { formatLagos } from "@/lib/lagos-time";
import { LOGO_FILES } from "@/lib/logo/files";
import { formatOrderNumber } from "@/lib/service-catalog";
import { requireAdminSection } from "@/server/access";
import { ForbiddenError, NotFoundError } from "@/server/errors";
import { getOrderLogo } from "@/server/services/logo-admin";

export const metadata: Metadata = {
  title: "Order logo",
  robots: { index: false },
};

async function load(orderId: string) {
  try {
    const viewer = await requireAdminSection("orders");
    return { viewer, order: await getOrderLogo(viewer, orderId) };
  } catch (error) {
    if (error instanceof ForbiddenError || error instanceof NotFoundError) {
      notFound();
    }
    throw error;
  }
}

/** The logo of one order. A DESIGNER sees no contact details or payments. */
export default async function OrderLogoAdminPage({
  params,
}: PageProps<"/admin/orders/[orderId]/logo">) {
  const { orderId } = await params;
  const { viewer, order } = await load(orderId);
  const { design } = order;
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
          Order {formatOrderNumber(order.number)} · Logo
        </p>
        <p className="font-heading text-[30px] leading-tight font-bold break-words">
          {order.registeredName}
        </p>
        <p className="mt-1 text-ink-3">{order.description}</p>
      </div>
      {design?.status === "DELIVERED" ? (
        <Card title={`Files, version ${design.version}`}>
          <p className="mb-2 text-sm text-muted-foreground">
            Made {formatLagos(design.updatedAt)}. The customer downloads these
            from their tracker.
          </p>
          <FileList
            files={LOGO_FILES}
            basePath={`/admin/orders/${order.id}/logo`}
          />
        </Card>
      ) : (
        <p
          role="note"
          className="rounded-[14px] border border-amber bg-amber-soft px-4 py-3 text-sm text-amber-text"
        >
          {design
            ? "The files aren’t ready yet. If this lasts more than a few minutes, save the logo again to retry."
            : "The customer hasn’t chosen a logo yet. You can design one for them."}
        </p>
      )}
      <AdminLogoEditor
        orderId={order.id}
        start={{
          name: order.name,
          description: order.description.slice(0, 300),
          industry: order.industry,
          config: design?.config ?? null,
        }}
      />
    </main>
  );
}
