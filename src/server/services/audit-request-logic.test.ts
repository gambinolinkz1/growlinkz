import { describe, expect, it, vi } from "vitest";

import type { AuditRequest } from "@/generated/prisma/client";
import { RateLimitedError } from "@/server/errors";

import {
  buildAuditRequestEmail,
  createAuditRequest,
  hashIp,
  RATE_LIMIT,
  sendAuditRequestEmail,
  type AuditRequestDb,
} from "./audit-request-logic";

function fakeDb(rows: AuditRequest[] = []) {
  const db = {
    auditRequest: {
      count: vi.fn(
        async ({
          where,
        }: {
          where: { ipHash: string; createdAt: { gte: Date } };
        }) =>
          rows.filter(
            (r) =>
              r.ipHash === where.ipHash && r.createdAt >= where.createdAt.gte,
          ).length,
      ),
      findFirst: vi.fn(
        async ({
          where,
        }: {
          where: { whatsapp: string; createdAt: { gte: Date } };
        }) =>
          rows.find(
            (r) =>
              r.whatsapp === where.whatsapp &&
              r.createdAt >= where.createdAt.gte,
          ) ?? null,
      ),
      findUnique: vi.fn(
        async ({ where }: { where: { id: string } }) =>
          rows.find((r) => r.id === where.id) ?? null,
      ),
      create: vi.fn(
        async ({
          data,
        }: {
          data: Pick<AuditRequest, "business" | "whatsapp" | "ipHash">;
        }) => {
          const row: AuditRequest = {
            id: `ar_${rows.length + 1}`,
            emailedAt: null,
            createdAt: new Date(),
            ...data,
          };
          rows.push(row);
          return row;
        },
      ),
      update: vi.fn(
        async ({
          where,
          data,
        }: {
          where: { id: string };
          data: Partial<AuditRequest>;
        }) => {
          const row = rows.find((r) => r.id === where.id)!;
          Object.assign(row, data);
          return row;
        },
      ),
    },
  };
  return { db: db as unknown as AuditRequestDb, raw: db, rows };
}

const now = new Date("2026-12-04T12:00:00Z");
const input = { business: "Verity Homes", whatsapp: "+2348031234567" };

function row(overrides: Partial<AuditRequest>): AuditRequest {
  return {
    id: "ar_old",
    business: "Old",
    whatsapp: "+2348000000000",
    ipHash: "ip-a",
    emailedAt: null,
    createdAt: now,
    ...overrides,
  };
}

describe("hashIp", () => {
  it("is keyed and never returns the raw IP", () => {
    const a = hashIp("102.89.1.1", "secret-1");
    expect(a).not.toContain("102.89");
    expect(a).toBe(hashIp("102.89.1.1", "secret-1"));
    expect(a).not.toBe(hashIp("102.89.1.1", "secret-2"));
  });
});

describe("createAuditRequest", () => {
  it("saves the request and queues the team email", async () => {
    const { db, rows } = fakeDb();
    const enqueueEmail = vi.fn(async () => {});
    const result = await createAuditRequest(
      { db, now, enqueueEmail },
      input,
      "ip-a",
    );
    expect(result.status).toBe("created");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ ...input, ipHash: "ip-a" });
    expect(enqueueEmail).toHaveBeenCalledWith(result.id);
  });

  it("rate limits an IP after the hourly maximum", async () => {
    const recent = Array.from({ length: RATE_LIMIT.max }, (_, i) =>
      row({
        id: `ar_${i}`,
        whatsapp: `+23480300000${i}0`,
        createdAt: new Date(now.getTime() - 10 * 60_000),
      }),
    );
    const { db, rows } = fakeDb(recent);
    const enqueueEmail = vi.fn(async () => {});
    await expect(
      createAuditRequest({ db, now, enqueueEmail }, input, "ip-a"),
    ).rejects.toBeInstanceOf(RateLimitedError);
    expect(rows).toHaveLength(RATE_LIMIT.max);
    expect(enqueueEmail).not.toHaveBeenCalled();
  });

  it("ignores requests older than the window and from other IPs", async () => {
    const { db } = fakeDb([
      ...Array.from({ length: RATE_LIMIT.max }, (_, i) =>
        row({
          id: `old_${i}`,
          createdAt: new Date(now.getTime() - 2 * 60 * 60_000),
        }),
      ),
      ...Array.from({ length: RATE_LIMIT.max }, (_, i) =>
        row({ id: `other_${i}`, ipHash: "ip-b" }),
      ),
    ]);
    const result = await createAuditRequest(
      { db, now, enqueueEmail: async () => {} },
      input,
      "ip-a",
    );
    expect(result.status).toBe("created");
  });

  it("treats the same WhatsApp number within 24h as a duplicate", async () => {
    const { db, rows } = fakeDb([
      row({ id: "ar_first", whatsapp: input.whatsapp, ipHash: "ip-z" }),
    ]);
    const enqueueEmail = vi.fn(async () => {});
    const result = await createAuditRequest(
      { db, now, enqueueEmail },
      input,
      "ip-a",
    );
    expect(result).toEqual({ status: "duplicate", id: "ar_first" });
    expect(rows).toHaveLength(1);
    expect(enqueueEmail).not.toHaveBeenCalled();
  });
});

describe("buildAuditRequestEmail", () => {
  it("escapes the business name in HTML and shows Lagos time", () => {
    const email = buildAuditRequestEmail({
      id: "ar_1",
      business: '<script>alert("x")</script>',
      whatsapp: "+2348031234567",
      createdAt: new Date("2026-12-04T12:00:00Z"),
    });
    expect(email.html).not.toContain("<script>");
    expect(email.html).toContain("&lt;script&gt;");
    expect(email.html).toContain("https://wa.me/2348031234567");
    expect(email.text).toContain("13:00");
    expect(email.text).toContain("(Lagos)");
  });
});

describe("sendAuditRequestEmail", () => {
  it("sends once with an idempotency key and records emailedAt", async () => {
    const { db, rows } = fakeDb([row({ id: "ar_1" })]);
    const send = vi.fn(async () => ({}));
    const deps = {
      db,
      now: () => now,
      from: "a@x.com",
      to: ["team@x.com"],
      send,
    };

    expect(await sendAuditRequestEmail(deps, "ar_1")).toBe("sent");
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: ["team@x.com"],
        idempotencyKey: "audit-request/ar_1",
      }),
    );
    expect(rows[0].emailedAt).toEqual(now);

    expect(await sendAuditRequestEmail(deps, "ar_1")).toBe("already-sent");
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not mark emailedAt when sending fails", async () => {
    const { db, rows } = fakeDb([row({ id: "ar_1" })]);
    const send = vi.fn(async () => {
      throw new Error("boom");
    });
    await expect(
      sendAuditRequestEmail(
        { db, now: () => now, from: "a@x.com", to: ["t@x.com"], send },
        "ar_1",
      ),
    ).rejects.toThrow("boom");
    expect(rows[0].emailedAt).toBeNull();
  });
});
