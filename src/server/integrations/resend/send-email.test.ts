import { describe, expect, it, vi } from "vitest";

import { IntegrationError } from "@/server/errors";

import { sendEmail } from "./send-email";

const email = {
  from: "a@x.com",
  to: ["b@x.com"],
  subject: "Hi",
  text: "Hi",
  html: "<p>Hi</p>",
  idempotencyKey: "k1",
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status });

describe("sendEmail", () => {
  it("sends with auth and idempotency headers", async () => {
    const fetchImpl = vi.fn(async () => json(200, { id: "em_1" }));
    await expect(sendEmail(email, "re_key", fetchImpl)).resolves.toEqual({
      id: "em_1",
    });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer re_key");
    expect(headers["Idempotency-Key"]).toBe("k1");
  });

  it("sends replies to our inbox unless told otherwise", async () => {
    const fetchImpl = vi.fn(async () => json(200, { id: "em_1" }));
    await sendEmail(email, "re_key", fetchImpl);
    await sendEmail({ ...email, replyTo: "c@x.com" }, "re_key", fetchImpl);
    const replyTo = (
      fetchImpl.mock.calls as unknown as [string, RequestInit][]
    ).map(([, init]) => JSON.parse(String(init.body)).reply_to);
    expect(replyTo).toEqual(["hello@growlinkz.com", "c@x.com"]);
  });

  it("retries once on 5xx", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(json(503, {}))
      .mockResolvedValueOnce(json(200, { id: "em_2" }));
    await expect(sendEmail(email, "re_key", fetchImpl)).resolves.toEqual({
      id: "em_2",
    });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("does not retry a 4xx and throws IntegrationError", async () => {
    const fetchImpl = vi.fn(async () => json(422, { message: "bad" }));
    await expect(sendEmail(email, "re_key", fetchImpl)).rejects.toBeInstanceOf(
      IntegrationError,
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("fails clearly without an API key", async () => {
    await expect(sendEmail(email, "", vi.fn())).rejects.toThrow(
      "RESEND_API_KEY is not set",
    );
  });
});
