import type { NameDecision, OrderStatus } from "@/generated/prisma/client";
import { hasRegistration } from "@/lib/service-catalog";

/** Replaces the name, email and phone on an order that was never paid for. */
export const ERASED = "deleted";

/** What is on the order; branding-only orders skip every CAC step. */
type Items = readonly { key: string }[];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Waiting for payment",
  PAID: "Paid",
  DOCUMENTS_NEEDED: "Documents needed",
  LAWYER_REVIEWING: "Lawyer reviewing",
  NAME_FILED: "Name filed with CAC",
  NAME_APPROVED: "Name approved",
  NAME_REJECTED: "Name rejected",
  REGISTRATION_FILED: "Registration filed",
  CERTIFICATE_READY: "Certificate ready",
  COMPLETED: "Completed",
  REFUNDED: "Refunded",
  CANCELLED: "Cancelled",
};

/** The status as the customer sees it. */
export function customerStatusLabel(status: OrderStatus, items: Items) {
  return status === "COMPLETED" && !hasRegistration(items)
    ? "Files ready"
    : ORDER_STATUS_LABELS[status];
}

export const ORDER_STATUSES = Object.keys(ORDER_STATUS_LABELS) as OrderStatus[];

/**
 * Where the team can move a paid order by hand. Name approved/rejected are
 * set with the name decision instead, so the backup switch can't be skipped.
 */
export const SETTABLE_STATUSES = [
  "PAID",
  "DOCUMENTS_NEEDED",
  "LAWYER_REVIEWING",
  "NAME_FILED",
  "REGISTRATION_FILED",
  "CERTIFICATE_READY",
  "COMPLETED",
  "REFUNDED",
  "CANCELLED",
] as const satisfies readonly OrderStatus[];
export type SettableStatus = (typeof SETTABLE_STATUSES)[number];

const BRANDING_STATUSES: readonly SettableStatus[] = [
  "PAID",
  "COMPLETED",
  "REFUNDED",
  "CANCELLED",
];

/** The statuses that make sense for what is on the order. */
export function settableStatuses(items: Items) {
  return hasRegistration(items) ? SETTABLE_STATUSES : BRANDING_STATUSES;
}

/** They are about money, so only the OWNER sets them. */
export const OWNER_ONLY_STATUSES: readonly OrderStatus[] = [
  "REFUNDED",
  "CANCELLED",
];

/** Paid for and still ours to do (or done): not unpaid, refunded, cancelled. */
export const PAID_STATUSES: OrderStatus[] = ORDER_STATUSES.filter(
  (status) =>
    status !== "PENDING_PAYMENT" &&
    status !== "REFUNDED" &&
    status !== "CANCELLED",
);

export function isPaidOrder(status: OrderStatus) {
  return PAID_STATUSES.includes(status);
}

export type OrderNames = {
  firstName: string;
  /** null on a branding-only order, where firstName is just the business. */
  backupName: string | null;
  firstNameDecision: NameDecision | null;
  backupNameDecision: NameDecision | null;
};

/** The name being filed: the backup once CAC rejects the first choice. */
export function activeName(order: OrderNames) {
  return order.firstNameDecision === "REJECTED" && order.backupName !== null
    ? order.backupName
    : order.firstName;
}

/** True when CAC has turned down both names: the customer must pick again. */
export function bothNamesRejected(order: OrderNames) {
  return (
    order.firstNameDecision === "REJECTED" &&
    order.backupNameDecision === "REJECTED"
  );
}

type StepDefinition = {
  key: string;
  statuses: readonly OrderStatus[];
  title: string;
  detail: (order: OrderNames) => string;
};

const PAID_STEP: StepDefinition = {
  key: "paid",
  statuses: ["PAID"],
  title: "Paid",
  detail: () => "Payment confirmed. Receipt sent to your email.",
};

/** A logo or business cards on their own: nothing goes to CAC. */
const BRANDING_STEPS: StepDefinition[] = [
  PAID_STEP,
  {
    key: "files",
    statuses: ["COMPLETED"],
    title: "Files ready",
    detail: () => "Download your files on this page.",
  },
];

const REGISTRATION_STEPS: StepDefinition[] = [
  PAID_STEP,
  {
    key: "documents",
    statuses: ["DOCUMENTS_NEEDED"],
    title: "Documents needed",
    detail: () => "Send us the documents listed on this page.",
  },
  {
    key: "review",
    statuses: ["LAWYER_REVIEWING"],
    title: "Lawyer reviewing",
    detail: () => "Your lawyer checks your documents and names.",
  },
  {
    key: "name-filed",
    statuses: ["NAME_FILED"],
    title: "Name filed with CAC",
    detail: (order) => `${activeName(order)} is with CAC for approval.`,
  },
  {
    key: "name-decision",
    statuses: ["NAME_APPROVED", "NAME_REJECTED"],
    title: "Name approved",
    detail: (order) => `CAC approves or rejects ${activeName(order)}.`,
  },
  {
    key: "registration-filed",
    statuses: ["REGISTRATION_FILED"],
    title: "Registration filed",
    detail: () => "Registration documents submitted. CAC is reviewing.",
  },
  {
    key: "certificate",
    statuses: ["CERTIFICATE_READY"],
    title: "Certificate ready",
    detail: () =>
      "CAC has issued your certificate. Your lawyer sends it to you.",
  },
  {
    key: "completed",
    statuses: ["COMPLETED"],
    title: "Completed",
    detail: () => "All done. Your business is registered.",
  },
];

/** The name step once CAC has answered (or is the current step). */
function describeNameDecision(order: OrderNames & { status: OrderStatus }) {
  if (order.status !== "NAME_REJECTED") {
    return {
      title: "Name approved",
      detail: `CAC approved ${activeName(order)}.`,
    };
  }
  return {
    title: "Name rejected",
    detail: bothNamesRejected(order)
      ? "CAC didn’t accept either name. We’ll contact you to choose a new one."
      : `CAC didn’t accept ${order.firstName}. We’re filing your backup name, ${order.backupName}.`,
  };
}

export type TimelineStep = {
  key: string;
  title: string;
  detail: string;
  state: "done" | "current" | "next";
  /** When the order last reached this step; null for steps not reached. */
  at: Date | null;
};

export type StatusChange = { status: OrderStatus; at: Date };

/**
 * The tracker's steps for an order, or null when it isn't on the path
 * (unpaid, refunded or cancelled). Dates come from the status history.
 */
export function buildTimeline(
  order: OrderNames & {
    status: OrderStatus;
    paidAt: Date | null;
    items: Items;
  },
  history: StatusChange[],
): TimelineStep[] | null {
  const steps = hasRegistration(order.items)
    ? REGISTRATION_STEPS
    : BRANDING_STEPS;
  const current = steps.findIndex((step) =>
    step.statuses.includes(order.status),
  );
  if (current === -1) return null;
  const finished = order.status === "COMPLETED";

  return steps.map((step, index) => {
    const state =
      index < current || finished
        ? "done"
        : index === current
          ? "current"
          : "next";
    const reachedAt = history
      .filter((change) => step.statuses.includes(change.status))
      .map((change) => change.at)
      .sort((a, b) => b.getTime() - a.getTime())[0];
    const at =
      state === "next"
        ? null
        : step.key === "paid"
          ? (order.paidAt ?? reachedAt ?? null)
          : (reachedAt ?? null);
    return {
      key: step.key,
      ...(step.key === "name-decision" && state !== "next"
        ? describeNameDecision(order)
        : { title: step.title, detail: step.detail(order) }),
      state,
      at,
    };
  });
}
