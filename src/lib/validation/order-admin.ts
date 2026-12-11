import { z } from "zod";

import { ORDER_STATUSES, SETTABLE_STATUSES } from "@/lib/order-status";
import { SERVICE_KEYS } from "@/lib/service-catalog";

const orderId = z.string().uuid();
const message = (max: number) =>
  z.string().trim().max(max, `Keep it under ${max} characters.`);

/** /admin/orders query string. Anything unknown is dropped, not an error. */
export const orderFiltersSchema = z.object({
  status: z.enum(ORDER_STATUSES).optional().catch(undefined),
  service: z.enum(SERVICE_KEYS).optional().catch(undefined),
  type: z.enum(["registration", "branding"]).optional().catch(undefined),
  q: z.string().trim().max(100).optional().catch(undefined),
});

export const statusChangeSchema = z.object({
  orderId,
  status: z.enum(SETTABLE_STATUSES, "Pick a status."),
  message: message(1000).optional(),
});

export const nameDecisionSchema = z.object({
  orderId,
  decision: z.enum(["APPROVED", "REJECTED"]),
});

export const assignLawyerSchema = z.object({
  orderId,
  /** Empty = unassign. */
  lawyerId: z
    .string()
    .max(64)
    .transform((value) => value || null),
});

export const scumlOverrideSchema = z.object({
  orderId,
  decision: z.enum(
    ["REQUIRED", "MAY_BE_REQUIRED", "NOT_REQUIRED"],
    "Pick a decision.",
  ),
  categoryId: z
    .string()
    .max(64)
    .transform((value) => value || null),
  note: message(500),
});

export const orderUpdateSchema = z.object({
  orderId,
  message: message(1000).min(2, "Write the update first."),
  public: z.boolean(),
});
