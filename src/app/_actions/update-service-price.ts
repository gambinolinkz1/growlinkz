"use server";

import * as Sentry from "@sentry/nextjs";
import { revalidatePath } from "next/cache";

import { servicePriceSchema } from "@/lib/validation/service-price";
import { requireAgencyRole } from "@/server/access";
import { ForbiddenError } from "@/server/errors";
import { updateServicePrice } from "@/server/services/service-prices";

export type PriceFormState = { ok: boolean; message: string } | null;

export async function saveServicePrice(
  _previous: PriceFormState,
  formData: FormData,
): Promise<PriceFormState> {
  try {
    const user = await requireAgencyRole("OWNER");
    const parsed = servicePriceSchema.safeParse({
      key: formData.get("key"),
      label: formData.get("label"),
      priceKobo: formData.get("price"),
      active: formData.get("active") === "on",
      sortOrder: formData.get("sortOrder"),
    });
    if (!parsed.success) {
      return { ok: false, message: parsed.error.issues[0].message };
    }
    await updateServicePrice(parsed.data, user.id);
  } catch (error) {
    if (error instanceof ForbiddenError) {
      return { ok: false, message: "Only the owner can change prices." };
    }
    Sentry.captureException(error, { tags: { action: "service-price" } });
    return { ok: false, message: "Couldn’t save. Please try again." };
  }
  revalidatePath("/admin/settings/prices");
  return { ok: true, message: "Saved" };
}
