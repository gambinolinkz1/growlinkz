"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import {
  assignLawyerSchema,
  nameDecisionSchema,
  orderUpdateSchema,
  scumlOverrideSchema,
  statusChangeSchema,
} from "@/lib/validation/order-admin";
import { requireAdminSection } from "@/server/access";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/server/errors";
import {
  addOrderUpdate,
  assignLawyer,
  changeOrderStatus,
  recordNameDecision,
} from "@/server/services/order-admin-actions";
import { overrideScuml } from "@/server/services/order-scuml-override";
import type { OrderViewer } from "@/server/services/order-access-logic";

export type OrderActionState = { ok: boolean; message: string } | null;

/** Parse → check the orders section → run → refresh the order's pages. */
async function run<S extends z.ZodType<{ orderId: string }>>(
  schema: S,
  raw: Record<string, unknown>,
  action: (viewer: OrderViewer, input: z.output<S>) => Promise<void>,
  done: string,
): Promise<OrderActionState> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0].message };
  }
  try {
    const viewer = await requireAdminSection("orders");
    await action(viewer, parsed.data);
  } catch (error) {
    if (error instanceof ValidationError) {
      return { ok: false, message: error.message };
    }
    if (error instanceof ForbiddenError) {
      return {
        ok: false,
        message:
          error.message === "Forbidden" ? "You can’t do that." : error.message,
      };
    }
    if (error instanceof NotFoundError) {
      return { ok: false, message: "Order not found." };
    }
    Sentry.captureException(error, { tags: { action: "admin.orders" } });
    return { ok: false, message: "Couldn’t save. Please try again." };
  }
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);
  revalidatePath("/admin/orders");
  return { ok: true, message: done };
}

const text = (formData: FormData, name: string) =>
  String(formData.get(name) ?? "");

export async function saveOrderStatus(
  _previous: OrderActionState,
  formData: FormData,
) {
  return run(
    statusChangeSchema,
    {
      orderId: text(formData, "orderId"),
      status: text(formData, "status"),
      message: text(formData, "message"),
    },
    changeOrderStatus,
    "Status changed. The customer is being emailed.",
  );
}

export async function saveNameDecision(
  _previous: OrderActionState,
  formData: FormData,
) {
  return run(
    nameDecisionSchema,
    {
      orderId: text(formData, "orderId"),
      decision: text(formData, "decision"),
    },
    recordNameDecision,
    "Saved. The customer is being emailed.",
  );
}

export async function saveLawyer(
  _previous: OrderActionState,
  formData: FormData,
) {
  return run(
    assignLawyerSchema,
    {
      orderId: text(formData, "orderId"),
      lawyerId: text(formData, "lawyerId"),
    },
    assignLawyer,
    "Saved",
  );
}

export async function saveScumlOverride(
  _previous: OrderActionState,
  formData: FormData,
) {
  return run(
    scumlOverrideSchema,
    {
      orderId: text(formData, "orderId"),
      decision: text(formData, "decision"),
      categoryId: text(formData, "categoryId"),
      note: text(formData, "note"),
    },
    overrideScuml,
    "SCUML decision saved",
  );
}

export async function saveOrderUpdate(
  _previous: OrderActionState,
  formData: FormData,
) {
  return run(
    orderUpdateSchema,
    {
      orderId: text(formData, "orderId"),
      message: text(formData, "message"),
      public: text(formData, "visibility") === "public",
    },
    addOrderUpdate,
    "Added",
  );
}
