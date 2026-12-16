import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, sendEmail } = vi.hoisted(() => ({
  db: {
    clientMembership: { findUnique: vi.fn(), findMany: vi.fn() },
    lead: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn() },
  },
  sendEmail: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/server/integrations/resend/send-email", () => ({ sendEmail }));

import {
  deliverLeadDigest,
  deliverLeadEmail,
  leadEmailMembers,
} from "./lead-emails";

const lead = {
  id: "lead_1",
  name: "<b>Ada</b>",
  phone: "+2348031234567",
  email: null,
  interest: "Land",
  message: null,
  channel: "Instagram",
  sourceLabel: "Duplex reel",
};
const member = (leadEmails: string) => ({
  id: "m1",
  leadEmails,
  clientId: "client_a",
  user: { email: "esther@verity.test" },
  client: { name: "Verity Homes" },
});

beforeEach(() => {
  vi.resetAllMocks();
  db.lead.findFirst.mockResolvedValue(lead);
});

describe("new lead email", () => {
  it("goes to members of the lead's client who want each lead", async () => {
    db.lead.findUnique.mockResolvedValue({ clientId: "client_a" });
    db.clientMembership.findMany.mockResolvedValue([{ id: "m1" }]);
    await expect(leadEmailMembers("lead_1")).resolves.toEqual(["m1"]);
    expect(db.clientMembership.findMany.mock.calls[0][0].where).toEqual({
      clientId: "client_a",
      leadEmails: "EACH",
    });
  });

  it("escapes what the visitor typed, and reads only the member's client", async () => {
    db.clientMembership.findUnique.mockResolvedValue(member("EACH"));
    await expect(deliverLeadEmail("lead_1", "m1")).resolves.toBe("sent");
    expect(db.lead.findFirst.mock.calls[0][0].where).toEqual({
      id: "lead_1",
      clientId: "client_a",
    });
    const email = sendEmail.mock.calls[0][0];
    expect(email.to).toEqual(["esther@verity.test"]);
    expect(email.html).not.toContain("<b>Ada</b>");
    expect(email.idempotencyKey).toBe("lead/lead_1/m1");
  });

  it.each([["OFF"], ["DAILY"]])("isn't sent to %s", async (choice) => {
    db.clientMembership.findUnique.mockResolvedValue(member(choice));
    await expect(deliverLeadEmail("lead_1", "m1")).resolves.toBe("skipped");
    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("daily summary", () => {
  it("covers one Lagos day, midnight to midnight", async () => {
    db.clientMembership.findUnique.mockResolvedValue(member("DAILY"));
    db.lead.findMany.mockResolvedValue([lead, lead]);
    await expect(deliverLeadDigest("m1", "2026-12-15")).resolves.toBe("sent");
    expect(db.lead.findMany.mock.calls[0][0].where).toEqual({
      clientId: "client_a",
      createdAt: {
        gte: new Date("2026-12-14T23:00:00Z"),
        lt: new Date("2026-12-15T23:00:00Z"),
      },
    });
    expect(sendEmail.mock.calls[0][0].subject).toBe("2 new leads yesterday");
  });

  it("is skipped on a quiet day", async () => {
    db.clientMembership.findUnique.mockResolvedValue(member("DAILY"));
    db.lead.findMany.mockResolvedValue([]);
    await expect(deliverLeadDigest("m1", "2026-12-15")).resolves.toBe(
      "no-leads",
    );
    expect(sendEmail).not.toHaveBeenCalled();
  });
});
