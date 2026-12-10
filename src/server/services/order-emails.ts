import "server-only";

import { absoluteUrl } from "@/lib/site-url";
import { trackerPath } from "@/lib/tracker-link";
import { db } from "@/server/db";
import { sendEmail } from "@/server/integrations/resend/send-email";
import {
  buildAddOnEmail,
  sendOrderEmail,
} from "@/server/services/order-email-logic";
import { parseOwnerEmails } from "@/server/services/user-sync";

const sender = () =>
  process.env.AUDIT_FROM_EMAIL || "Growlinkz <onboarding@resend.dev>";

/**
 * Receipt or owner notice for a service added later. Resend drops repeats of
 * the idempotency key, so a retried job can't send it twice.
 */
export async function deliverAddOnEmail(
  paymentId: string,
  kind: "receipt" | "owner",
) {
  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    include: { order: true },
  });
  if (!payment?.addOn || payment.status !== "PAID") return "missing";
  const to =
    kind === "receipt"
      ? [payment.order.customerEmail]
      : [...parseOwnerEmails(process.env.OWNER_EMAILS)];
  if (to.length === 0) throw new Error("OWNER_EMAILS is not set");
  await sendEmail({
    from: sender(),
    to,
    ...buildAddOnEmail(
      payment,
      kind,
      absoluteUrl(trackerPath(payment.order.trackingToken)),
    ),
    idempotencyKey: `add-on-${kind}/${payment.id}`,
  });
  return "sent";
}

export function deliverOrderEmail(orderId: string, kind: "receipt" | "owner") {
  return sendOrderEmail(
    {
      db,
      now: () => new Date(),
      from: sender(),
      ownerEmails: [...parseOwnerEmails(process.env.OWNER_EMAILS)],
      trackerUrl: (token) => absoluteUrl(trackerPath(token)),
      send: (email) => sendEmail(email),
    },
    orderId,
    kind,
  );
}
