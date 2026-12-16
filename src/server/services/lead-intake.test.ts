import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, send } = vi.hoisted(() => ({
  db: {
    client: { findUnique: vi.fn() },
    lead: { create: vi.fn() },
    rateLimitEvent: { count: vi.fn(), create: vi.fn() },
  },
  send: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("@/server/db", () => ({ db }));
vi.mock("@/inngest/client", () => ({ inngest: { send } }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

import { OPTIONS, POST } from "@/app/api/leads/[clientKey]/route";
import { Prisma } from "@/generated/prisma/client";

import { hashLeadKey } from "./lead-key";

const KEY = `glk_${"a".repeat(32)}`;
const SITE = "https://verityhomes.ng";
const lead = { name: "Ada Obi", phone: "0803 123 4567", interest: "Land" };

type Options = {
  key?: string;
  origin?: string | null;
  body?: BodyInit;
  type?: string;
};
function call(
  handler: typeof POST,
  { key = KEY, origin = SITE, body, type = "application/json" }: Options = {},
) {
  const isPost = handler === POST;
  return handler(
    new Request(`https://growlinkz.test/api/leads/${key}`, {
      method: isPost ? "POST" : "OPTIONS",
      headers: {
        ...(origin !== null && { origin }),
        "x-forwarded-for": "10.0.0.1",
        ...(isPost && { "content-type": type }),
      },
      body: isPost ? (body ?? JSON.stringify(lead)) : undefined,
    }),
    { params: Promise.resolve({ clientKey: key }) },
  );
}
const post = (options?: Options) => call(POST, options);
const allowOrigin = (response: Response) =>
  response.headers.get("access-control-allow-origin");

beforeEach(() => {
  vi.resetAllMocks();
  db.client.findUnique.mockImplementation(
    async ({ where }: { where: { leadKeyHash: string } }) =>
      where.leadKeyHash === hashLeadKey(KEY)
        ? { id: "client_a", websiteUrl: `${SITE}/` }
        : null,
  );
  db.rateLimitEvent.count.mockResolvedValue(0);
  db.lead.create.mockResolvedValue({ id: "lead_1" });
});

describe("the key", () => {
  it("decides whose lead it is, whatever the form says", async () => {
    const response = await post({
      body: JSON.stringify({ ...lead, clientId: "client_b", status: "WON" }),
    });
    expect(response.status).toBe(201);
    const { data } = db.lead.create.mock.calls[0][0];
    expect(data).toMatchObject({
      clientId: "client_a",
      name: "Ada Obi",
      phone: "+2348031234567",
      channel: "Website form",
    });
    expect(data).not.toHaveProperty("status");
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "lead-created-lead_1",
        data: { leadId: "lead_1" },
      }),
    );
  });

  it.each([`glk_${"b".repeat(32)}`, "nonsense", "client_a"])(
    "refuses %s, without CORS headers",
    async (key) => {
      const response = await post({ key });
      expect(response.status).toBe(404);
      expect(allowOrigin(response)).toBeNull();
      expect(db.lead.create).not.toHaveBeenCalled();
    },
  );
});

describe("CORS", () => {
  it.each([SITE, "https://www.verityhomes.ng"])("allows %s", async (origin) => {
    const response = await post({ origin });
    expect(response.status).toBe(201);
    expect(allowOrigin(response)).toBe(origin);
    expect(response.headers.get("vary")).toBe("Origin");
  });

  it.each([
    "https://evil.example",
    "https://verityhomes.ng.evil.example",
    "https://evilverityhomes.ng",
    "http://verityhomes.ng",
    "https://blog.verityhomes.ng",
    "null",
  ])("refuses %s", async (origin) => {
    for (const handler of [POST, OPTIONS]) {
      const response = await call(handler, { origin });
      expect(response.status).toBe(403);
      expect(allowOrigin(response)).toBeNull();
    }
    expect(db.lead.create).not.toHaveBeenCalled();
  });

  it("refuses every browser until the client has a website", async () => {
    db.client.findUnique.mockResolvedValue({
      id: "client_a",
      websiteUrl: null,
    });
    expect((await post()).status).toBe(403);
  });

  it("answers the preflight", async () => {
    const response = await call(OPTIONS);
    expect(response.status).toBe(204);
    expect(allowOrigin(response)).toBe(SITE);
    expect(response.headers.get("access-control-allow-methods")).toContain(
      "POST",
    );
    expect(response.headers.get("access-control-allow-headers")).toBe(
      "Content-Type",
    );
  });

  it("lets the client's own server post without an Origin", async () => {
    const response = await post({ origin: null });
    expect(response.status).toBe(201);
    expect(allowOrigin(response)).toBeNull();
  });
});

describe("rate limits", () => {
  const atLimit = (bucket: string, max: number) =>
    db.rateLimitEvent.count.mockImplementation(
      async ({ where }: { where: { bucket: string } }) =>
        where.bucket === bucket ? max : 0,
    );

  it.each([
    ["leads.visitor", 30],
    ["leads.client", 300],
  ])("stops at %s = %i an hour", async (bucket, max) => {
    atLimit(bucket, max - 1);
    expect((await post()).status).toBe(201);
    atLimit(bucket, max);
    const response = await post();
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("3600");
    // Readable by the site, so it can tell the visitor.
    expect(allowOrigin(response)).toBe(SITE);
    expect(db.lead.create).toHaveBeenCalledTimes(1);
  });

  it("never stores the visitor's IP", async () => {
    await post();
    expect(JSON.stringify(db.rateLimitEvent.create.mock.calls)).not.toContain(
      "10.0.0.1",
    );
  });
});

describe("the form", () => {
  it("drops bots that fill the hidden field, and doesn't say so", async () => {
    const response = await post({
      body: JSON.stringify({ ...lead, _gotcha: "http://spam.example" }),
    });
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ ok: true });
    expect(db.lead.create).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });

  it("takes ordinary form posts", async () => {
    const type = "application/x-www-form-urlencoded";
    const body = "name=Ada&email=ada%40example.com&phone=&_gotcha=";
    expect((await post({ type, body })).status).toBe(201);
    expect(db.lead.create.mock.calls[0][0].data).toMatchObject({
      name: "Ada",
      email: "ada@example.com",
    });
  });

  it("records where the lead came from, without the page's query", async () => {
    await post({
      body: JSON.stringify({
        ...lead,
        page: "https://verityhomes.ng/buy?fbclid=abc",
        utm_source: "ig",
        utm_campaign: "Duplex reel",
      }),
    });
    expect(db.lead.create.mock.calls[0][0].data).toMatchObject({
      channel: "Instagram",
      sourceLabel: "Duplex reel",
      landingPage: "/buy",
    });
  });

  it.each([
    ["no way to reply", JSON.stringify({ name: "Ada" })],
    ["no name", JSON.stringify({ phone: "08031234567" })],
    ["a bad email", JSON.stringify({ name: "Ada", email: "nope" })],
    ["broken JSON", "{"],
    ["a list", "[]"],
    ["too much", JSON.stringify({ ...lead, message: "x".repeat(30_000) })],
  ])("refuses %s", async (_name, body) => {
    expect((await post({ body })).status).toBe(400);
    expect(db.lead.create).not.toHaveBeenCalled();
  });

  it("saves a resent enquiry once", async () => {
    db.lead.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("duplicate", {
        code: "P2002",
        clientVersion: "test",
      }),
    );
    const response = await post({
      body: JSON.stringify({ ...lead, id: "form-77" }),
    });
    expect(response.status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it("keeps the lead when the email can't be queued", async () => {
    send.mockRejectedValue(new Error("down"));
    expect((await post()).status).toBe(201);
  });

  it("hides our errors", async () => {
    db.lead.create.mockRejectedValue(new Error("secret detail"));
    const response = await post();
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("secret detail");
  });
});
