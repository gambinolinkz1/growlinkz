import { createVerify, generateKeyPairSync } from "node:crypto";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { IntegrationError } from "@/server/errors";

import { checkGa4, fetchGa4 } from "./analytics";
import { accessToken, clearTokenCache, signAssertion } from "./auth";
import { googleConfig } from "./config";
import { GoogleAccessError } from "./request";
import { fetchSearch } from "./search-console";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});
const config = { email: "sync@growlinkz.iam.gserviceaccount.com", privateKey };
const NOW = new Date("2026-12-17T10:00:00Z");

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

/** Answers the token URL itself; `api` answers every other call in turn. */
function fakeFetch(...api: Response[]) {
  return vi.fn(async (url: string | URL | Request) =>
    String(url).includes("oauth2.googleapis.com")
      ? json({ access_token: "tok", expires_in: 3600 })
      : (api.shift() ?? json({ error: "no more" }, 500)),
  );
}

beforeEach(() => clearTokenCache());

describe("googleConfig", () => {
  const key = Buffer.from(
    JSON.stringify({ client_email: config.email, private_key: privateKey }),
  ).toString("base64");

  it("reads the base64 key file", () => {
    expect(
      googleConfig({ GOOGLE_SA_EMAIL: config.email, GOOGLE_SA_KEY: key }),
    ).toEqual(config);
  });

  it("is null when unset or unreadable", () => {
    expect(googleConfig({ GOOGLE_SA_EMAIL: config.email })).toBeNull();
    expect(
      googleConfig({
        GOOGLE_SA_EMAIL: config.email,
        GOOGLE_SA_KEY: "bm9wZQ==",
      }),
    ).toBeNull();
  });
});

describe("service-account token", () => {
  it("signs an RS256 JWT for the read-only scopes", () => {
    const jwt = signAssertion(config, NOW);
    const [header, claims, signature] = jwt.split(".");
    const verify = createVerify("RSA-SHA256");
    verify.update(`${header}.${claims}`);
    expect(verify.verify(publicKey, Buffer.from(signature, "base64url"))).toBe(
      true,
    );
    const body = JSON.parse(Buffer.from(claims, "base64url").toString());
    expect(body).toMatchObject({
      iss: config.email,
      aud: "https://oauth2.googleapis.com/token",
      exp: body.iat + 3600,
    });
    expect(body.scope).toContain("analytics.readonly");
    expect(body.scope).toContain("webmasters.readonly");
  });

  it("reuses the token until it nearly expires", async () => {
    const fetchImpl = fakeFetch();
    await accessToken(config, fetchImpl, NOW);
    await accessToken(config, fetchImpl, new Date(NOW.getTime() + 30 * 60_000));
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    await accessToken(config, fetchImpl, new Date(NOW.getTime() + 3600_000));
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("reports a refused key without Google's body", async () => {
    const fetchImpl = vi.fn(async () =>
      json({ error: "invalid_grant", detail: "secret stuff" }, 400),
    );
    const error = await accessToken(config, fetchImpl, NOW).catch((e) => e);
    expect(error).toBeInstanceOf(IntegrationError);
    expect(error.status).toBe(400);
    expect(error.message).not.toContain("secret");
  });
});

describe("fetchGa4", () => {
  const report = (rows: [string[], string[]][]) => ({
    rows: rows.map(([dims, metrics]) => ({
      dimensionValues: dims.map((value) => ({ value })),
      metricValues: metrics.map((value) => ({ value })),
    })),
  });

  it("maps the four reports into days, sources, pages and key events", async () => {
    const fetchImpl = fakeFetch(
      json({
        reports: [
          report([[["20261216"], ["40", "31"]]]),
          report([[["20261216", "Organic Search", "google"], ["25"]]]),
          report([[["20261216", "/services"], ["12"]]]),
          report([
            [["20261216", "whatsapp_click"], ["3"]],
            [["20261216", "page_view"], ["99"]],
          ]),
        ],
      }),
    );
    const data = await fetchGa4(config, "123456", "2026-12-16", "2026-12-16", {
      fetchImpl,
    });
    expect(data).toEqual({
      days: [{ day: "2026-12-16", sessions: 40, users: 31 }],
      sources: [
        {
          day: "2026-12-16",
          channel: "Organic Search",
          source: "google",
          sessions: 25,
        },
      ],
      pages: [{ day: "2026-12-16", path: "/services", views: 12 }],
      events: [{ day: "2026-12-16", event: "whatsapp_click", count: 3 }],
    });
    const [url, init] = fetchImpl.mock.calls[1] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toContain("properties/123456:batchRunReports");
    expect(new Headers(init.headers).get("authorization")).toBe("Bearer tok");
  });

  it("treats empty reports as no rows", async () => {
    const fetchImpl = fakeFetch(json({ reports: [{}, {}, {}, {}] }));
    const data = await fetchGa4(config, "1", "2026-12-01", "2026-12-02", {
      fetchImpl,
    });
    expect(data.days).toEqual([]);
  });

  it("throws GoogleAccessError on 403 without retrying", async () => {
    const fetchImpl = fakeFetch(json({ error: {} }, 403));
    const error = await checkGa4(config, "1", { fetchImpl }).catch((e) => e);
    expect(error).toBeInstanceOf(GoogleAccessError);
    expect(error.api).toBe("ga4");
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("retries 429 and 5xx, then succeeds", async () => {
    const fetchImpl = fakeFetch(
      json({}, 429),
      json({}, 503),
      json({ reports: [{}, {}, {}, {}] }),
    );
    await fetchGa4(config, "1", "2026-12-01", "2026-12-01", {
      fetchImpl,
      retryDelayMs: 0,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(4);
  });

  it("gives up after three failures", async () => {
    const fetchImpl = fakeFetch(json({}, 500), json({}, 500), json({}, 500));
    const error = await checkGa4(config, "1", {
      fetchImpl,
      retryDelayMs: 0,
    }).catch((e) => e);
    expect(error).toBeInstanceOf(IntegrationError);
    expect(error).not.toBeInstanceOf(GoogleAccessError);
    expect(error.status).toBe(500);
  });
});

describe("fetchSearch", () => {
  it("reads daily totals and queries for the encoded site", async () => {
    const fetchImpl = fakeFetch(
      json({
        rows: [
          { keys: ["2026-12-16"], clicks: 4, impressions: 120, position: 8.2 },
        ],
      }),
      json({
        rows: [
          {
            keys: ["2026-12-16", "logo design lagos"],
            clicks: 2,
            impressions: 40,
            position: 5.5,
          },
        ],
      }),
    );
    const data = await fetchSearch(
      config,
      "sc-domain:example.com",
      "2026-12-16",
      "2026-12-16",
      { fetchImpl },
    );
    expect(data.days).toEqual([
      { day: "2026-12-16", clicks: 4, impressions: 120 },
    ]);
    expect(data.queries[0]).toMatchObject({
      query: "logo design lagos",
      position: 5.5,
    });
    expect(String(fetchImpl.mock.calls[1][0])).toContain(
      "sites/sc-domain%3Aexample.com/searchAnalytics/query",
    );
  });

  it("throws GoogleAccessError when the site isn't shared", async () => {
    const fetchImpl = fakeFetch(json({}, 403));
    const error = await fetchSearch(config, "https://x.com/", "a", "b", {
      fetchImpl,
    }).catch((e) => e);
    expect(error).toBeInstanceOf(GoogleAccessError);
    expect(error.api).toBe("search-console");
  });
});
