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
 */
export function whatsappUrl(number: string | undefined, message: string) {
  const digits = (number ?? "").replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function whatsappRegisterUrl(
  number: string | undefined,
  request: RegisterRequest,
) {
  return whatsappUrl(number, registerMessage(request));
}
