import { describe, expect, it } from "vitest";

import { invoiceState } from "./invoices";
import { formatAgo, lagosDay, lagosMonthStart, monthLabel } from "./lagos-time";
import { leadsToCsv } from "./leads";
import { invoiceSchema, reportSchema } from "./validation/client-admin";
import { normalizeWebsiteUrl } from "./website-url";

describe("Lagos dates", () => {
  // 23:30 UTC on 30 November is already December in Lagos.
  const now = new Date("2026-11-30T23:30:00Z");

  it("changes month and day at midnight in Lagos", () => {
    expect(lagosMonthStart(now)).toEqual(new Date("2026-11-30T23:00:00Z"));
    expect(lagosMonthStart(now, -1)).toEqual(new Date("2026-10-31T23:00:00Z"));
    expect(lagosMonthStart(new Date("2026-01-15T12:00:00Z"), -1)).toEqual(
      new Date("2025-11-30T23:00:00Z"),
    );
    expect(lagosDay(now)).toBe("2026-12-01");
    expect(monthLabel("2026-12")).toBe("December 2026");
  });

  it("says how long ago", () => {
    const ago = (iso: string) =>
      formatAgo(new Date(iso), new Date("2026-12-16T12:00:00Z"));
    expect(ago("2026-12-16T11:59:40Z")).toBe("Just now");
    expect(ago("2026-12-16T11:48:00Z")).toBe("12 min ago");
    expect(ago("2026-12-16T09:00:00Z")).toBe("3 hr ago");
    expect(ago("2026-12-15T20:00:00Z")).toBe("Yesterday");
    expect(ago("2026-12-04T09:00:00Z")).toBe("4 Dec 2026");
  });
});

it("calls an invoice overdue only after its due day ends in Lagos", () => {
  const { dueAt } = invoiceSchema.parse({
    clientId: "c1",
    item: "Growth plan",
    amountKobo: "300,000",
    billedEmail: "a@example.com",
    dueAt: "2027-01-01",
  });
  const invoice = { status: "DUE" as const, dueAt };
  const at = (iso: string) => invoiceState(invoice, new Date(iso));
  expect(at("2027-01-01T22:59:00Z")).toBe("DUE");
  expect(at("2027-01-01T23:00:00Z")).toBe("OVERDUE");
  expect(
    invoiceState({ ...invoice, status: "PAID" }, new Date("2028-01-01")),
  ).toBe("PAID");
});

describe("websites", () => {
  it.each([
    ["verityhomes.ng", "https://verityhomes.ng/"],
    [
      " http://www.Verity-Homes.com.ng/home ",
      "https://www.verity-homes.com.ng/home",
    ],
  ])("reads %s", (raw, url) => {
    expect(normalizeWebsiteUrl(raw)).toBe(url);
  });

  it.each([
    "javascript:alert(1)",
    "ftp://x.com",
    "localhost",
    "https://127.0.0.1",
    "https://a@verityhomes.ng",
    "not a site",
  ])("refuses %s", (raw) => {
    expect(normalizeWebsiteUrl(raw)).toBeNull();
  });
});

describe("leads CSV", () => {
  const lead = {
    createdAt: new Date("2026-12-04T09:31:00Z"),
    name: '=HYPERLINK("http://evil.example")',
    phone: "+2348031234567",
    email: null,
    interest: "Land, Epe",
    message: "-2+3",
    channel: "Instagram",
    sourceLabel: "@verity",
    status: "NEW" as const,
  };
  const [, row] = leadsToCsv([lead]).split("\r\n");

  it("never lets a spreadsheet run what a visitor typed", () => {
    expect(row).toContain(`"'=HYPERLINK(""http://evil.example"")"`);
    expect(row).toContain(`"'-2+3"`);
    expect(row).toContain(`"'@verity"`);
  });

  it("keeps phone numbers, commas and Lagos time", () => {
    expect(row).toContain('"4 Dec 2026 10:31"');
    expect(row).toContain('"+2348031234567"');
    expect(row).toContain('"Land, Epe"');
  });
});

describe("report form", () => {
  const report = {
    clientId: "c1",
    month: "2026-11",
    headline: "Leads grew",
    summary: "",
    fileKey: "k",
  };
  it("drops empty rows and refuses half-filled ones", () => {
    const parse = (numbers: { label: string; value: string }[]) =>
      reportSchema.safeParse({ ...report, numbers });
    expect(
      parse([
        { label: "Leads", value: "128" },
        { label: "", value: "" },
      ]).data?.numbers,
    ).toEqual([{ label: "Leads", value: "128" }]);
    expect(parse([{ label: "", value: "128" }]).success).toBe(false);
  });
});
