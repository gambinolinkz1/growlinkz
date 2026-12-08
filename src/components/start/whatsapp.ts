import {
  BUSINESS_TYPES,
  type BusinessType,
} from "@/server/services/names-logic";

export type RegisterRequest = {
  first: string;
  backup: string;
  type: BusinessType;
};

/** The prefilled WhatsApp message for "Register it with us". */
export function registerMessage({ first, backup, type }: RegisterRequest) {
  return [
    "Hi Growlinkz, I'd like to register my business.",
    `First choice: ${first}`,
    `Backup name: ${backup}`,
    `Business type: ${BUSINESS_TYPES[type]}`,
  ].join("\n");
}

/**
 * wa.me link to our number with the message filled in. `number` may contain
 * "+", spaces or dashes; without one, WhatsApp asks who to send it to.
 * Stands in for /start/order until that page exists.
 */
export function whatsappRegisterUrl(
  number: string | undefined,
  request: RegisterRequest,
) {
  const digits = (number ?? "").replace(/\D/g, "");
  const text = encodeURIComponent(registerMessage(request));
  return `https://wa.me/${digits}?text=${text}`;
}
