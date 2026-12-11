import { describe, expect, it } from "vitest";

import type { OrderStatus } from "@/generated/prisma/client";

import {
  activeName,
  buildTimeline,
  customerStatusLabel,
  type OrderNames,
  type StatusChange,
} from "./order-status";

const names: OrderNames = {
  firstName: "Crestgate Homes",
  backupName: "Keystone Homes",
  firstNameDecision: null,
  backupNameDecision: null,
};
const paidAt = new Date("2026-12-04T09:31:00Z");
const at = (iso: string) => new Date(iso);

function timeline(
  status: OrderStatus,
  history: StatusChange[] = [],
  overrides: Partial<OrderNames> = {},
) {
  return buildTimeline(
    {
      ...names,
      ...overrides,
      status,
      paidAt,
      items: [{ key: "CAC_BUSINESS_NAME" }],
    },
    history,
  );
}

describe("buildTimeline", () => {
  it("has the eight steps in order, with only the current one highlighted", () => {
    const steps = timeline("LAWYER_REVIEWING", [
      { status: "DOCUMENTS_NEEDED", at: at("2026-12-04T13:05:00Z") },
      { status: "LAWYER_REVIEWING", at: at("2026-12-05T08:00:00Z") },
    ])!;
    expect(steps.map((step) => step.title)).toEqual([
      "Paid",
      "Documents needed",
      "Lawyer reviewing",
      "Name filed with CAC",
      "Name approved",
      "Registration filed",
      "Certificate ready",
      "Completed",
    ]);
    expect(steps.map((step) => step.state)).toEqual([
      "done",
      "done",
      "current",
      "next",
      "next",
      "next",
      "next",
      "next",
    ]);
    expect(steps.filter((step) => step.state === "current")).toHaveLength(1);
  });

  it("dates each reached step (paid from the payment), never future ones", () => {
    const steps = timeline("DOCUMENTS_NEEDED", [
      { status: "DOCUMENTS_NEEDED", at: at("2026-12-04T13:05:00Z") },
    ])!;
    expect(steps[0].at).toEqual(paidAt);
    expect(steps[1].at).toEqual(at("2026-12-04T13:05:00Z"));
    expect(steps.slice(2).every((step) => step.at === null)).toBe(true);
  });

  it("uses the latest time a step was reached, e.g. after a re-filing", () => {
    const steps = timeline("NAME_FILED", [
      { status: "NAME_FILED", at: at("2026-12-05T08:00:00Z") },
      { status: "NAME_REJECTED", at: at("2026-12-06T08:00:00Z") },
      { status: "NAME_FILED", at: at("2026-12-07T08:00:00Z") },
    ])!;
    expect(steps[3].at).toEqual(at("2026-12-07T08:00:00Z"));
    expect(steps[4]).toMatchObject({ state: "next", at: null });
  });

  it("says the backup name is being filed after the first is rejected", () => {
    const rejected = { firstNameDecision: "REJECTED" as const };
    const steps = timeline("NAME_REJECTED", [], rejected)!;
    expect(steps[4]).toMatchObject({
      title: "Name rejected",
      state: "current",
      detail:
        "CAC didn’t accept Crestgate Homes. We’re filing your backup name, Keystone Homes.",
    });
    expect(timeline("NAME_FILED", [], rejected)![3].detail).toBe(
      "Keystone Homes is with CAC for approval.",
    );
  });

  it("asks for a new name when both are rejected", () => {
    const steps = timeline("NAME_REJECTED", [], {
      firstNameDecision: "REJECTED",
      backupNameDecision: "REJECTED",
    })!;
    expect(steps[4].detail).toMatch(/either name/);
  });

  it("names the approved name once CAC approves", () => {
    expect(timeline("NAME_APPROVED")![4]).toMatchObject({
      title: "Name approved",
      detail: "CAC approved Crestgate Homes.",
    });
  });

  it("marks every step done when completed", () => {
    expect(timeline("COMPLETED")!.every((step) => step.state === "done")).toBe(
      true,
    );
  });

  it("has no timeline for unpaid, refunded or cancelled orders", () => {
    expect(timeline("PENDING_PAYMENT")).toBeNull();
    expect(timeline("REFUNDED")).toBeNull();
    expect(timeline("CANCELLED")).toBeNull();
  });
});

describe("activeName", () => {
  it("switches to the backup once the first choice is rejected", () => {
    expect(activeName(names)).toBe("Crestgate Homes");
    expect(activeName({ ...names, firstNameDecision: "REJECTED" })).toBe(
      "Keystone Homes",
    );
  });
});

describe("a branding-only order", () => {
  const branding = (
    key: string,
    status: OrderStatus,
    history = [] as StatusChange[],
  ) =>
    buildTimeline(
      { ...names, backupName: null, status, paidAt, items: [{ key }] },
      history,
    );

  it.each(["LOGO", "BUSINESS_CARD"])(
    "%s has two steps, with nothing about CAC",
    (key) => {
      const steps = branding(key, "PAID")!;
      expect(steps.map(({ title, state, at }) => [title, state, at])).toEqual([
        ["Paid", "current", paidAt],
        ["Files ready", "next", null],
      ]);
      expect(JSON.stringify(steps)).not.toMatch(/CAC|lawyer|name/i);
    },
  );

  it("is all done once the files are ready, with the date", () => {
    const done = at("2026-12-04T09:35:00Z");
    const steps = branding("LOGO", "COMPLETED", [
      { status: "COMPLETED", at: done },
    ])!;
    expect(steps.map((step) => [step.state, step.at])).toEqual([
      ["done", paidAt],
      ["done", done],
    ]);
  });

  it("has no steps while unpaid or once refunded", () => {
    expect(branding("LOGO", "PENDING_PAYMENT")).toBeNull();
    expect(branding("LOGO", "REFUNDED")).toBeNull();
  });

  it("says Files ready instead of Completed", () => {
    expect(customerStatusLabel("COMPLETED", [{ key: "LOGO" }])).toBe(
      "Files ready",
    );
    expect(
      customerStatusLabel("COMPLETED", [{ key: "CAC_LTD" }, { key: "LOGO" }]),
    ).toBe("Completed");
  });
});
