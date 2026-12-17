import { expect, test } from "@playwright/test";

// Proxies and Vercel pass the address people typed in the Host header.
const as = (host: string) => ({ headers: { host }, maxRedirects: 0 });

for (const host of ["growlinkz.com", "growlinkz.vercel.app"]) {
  test(`${host} moves to www for good, query and all`, async ({ request }) => {
    for (const [path, target] of [
      ["/", "https://www.growlinkz.com/"],
      [
        "/start/logo?design=abc",
        "https://www.growlinkz.com/start/logo?design=abc",
      ],
      ["/apiary", "https://www.growlinkz.com/apiary"],
    ]) {
      const response = await request.get(path, as(host));
      expect(response.status(), path).toBe(308);
      expect(response.headers().location, path).toBe(target);
    }
  });

  test(`${host} answers /api itself, so posts aren't lost`, async ({
    request,
  }) => {
    const lead = await request.post("/api/leads/not-a-key", {
      ...as(host),
      data: {},
    });
    expect(lead.status()).not.toBe(308);
    const webhook = await request.post("/api/paystack/webhook", {
      ...as(host),
      data: "{}",
    });
    expect(webhook.status()).not.toBe(308);
  });
}

test("www and preview addresses are not redirected", async ({ request }) => {
  for (const host of [
    "www.growlinkz.com",
    "growlinkz-git-feat-x.vercel.app",
    "growlinkz.com.evil.example",
  ]) {
    const response = await request.get("/", as(host));
    expect(response.status(), host).toBe(200);
  }
});
