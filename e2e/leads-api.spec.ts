import { createHash, randomBytes, randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";
import { Client } from "pg";

/** The test database only: playwright.config.ts loads .env.test. */
async function sql(text: string, values: unknown[] = []) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await client.query(text, values);
  } finally {
    await client.end();
  }
}

async function createClient(domain: string) {
  const id = randomUUID();
  const key = `glk_${randomBytes(24).toString("base64url")}`;
  await sql(
    `INSERT INTO "Client" ("id", "slug", "name", "websiteUrl", "leadKeyHash",
       "updatedAt")
     VALUES ($1, $1, 'E2E client', $2, $3, now())`,
    [id, `https://${domain}/`, createHash("sha256").update(key).digest("hex")],
  );
  return { id, key };
}

async function leadsOf(clientId: string) {
  const { rows } = await sql(
    `SELECT "name", "phone", "status" FROM "Lead" WHERE "clientId" = $1`,
    [clientId],
  );
  return rows;
}

const lead = { name: "Adaeze O.", phone: "08031234567", message: "Hello" };
let a: Awaited<ReturnType<typeof createClient>>;
let b: Awaited<ReturnType<typeof createClient>>;

test.beforeEach(async () => {
  a = await createClient("client-a.example");
  b = await createClient("client-b.example");
});

test.afterEach(async () => {
  const ids = [a.id, b.id];
  await sql(`DELETE FROM "Lead" WHERE "clientId" = ANY($1)`, [ids]);
  await sql(`DELETE FROM "Client" WHERE "id" = ANY($1)`, [ids]);
});

test("a lead from the client's own website reaches only that client", async ({
  request,
}) => {
  const origin = "https://www.client-a.example";
  const response = await request.post(`/api/leads/${a.key}`, {
    headers: { origin },
    data: lead,
  });
  expect(response.status()).toBe(201);
  expect(response.headers()["access-control-allow-origin"]).toBe(origin);
  expect(await leadsOf(a.id)).toEqual([
    { name: "Adaeze O.", phone: "+2348031234567", status: "NEW" },
  ]);
  expect(await leadsOf(b.id)).toEqual([]);
});

test("other websites, wrong keys and bots save nothing", async ({
  request,
}) => {
  const otherSite = await request.post(`/api/leads/${a.key}`, {
    headers: { origin: "https://client-b.example" },
    data: lead,
  });
  expect(otherSite.status()).toBe(403);
  expect(otherSite.headers()["access-control-allow-origin"]).toBeUndefined();

  const wrongKey = await request.post(`/api/leads/glk_${"x".repeat(32)}`, {
    headers: { origin: "https://client-a.example" },
    data: lead,
  });
  expect(wrongKey.status()).toBe(404);

  // Bots get the normal answer so they don't learn about the hidden field.
  const bot = await request.post(`/api/leads/${a.key}`, {
    headers: { origin: "https://client-a.example" },
    data: { ...lead, _gotcha: "spam" },
  });
  expect(bot.status()).toBe(201);

  expect(await leadsOf(a.id)).toEqual([]);
  expect(await leadsOf(b.id)).toEqual([]);
});

test("signed-out visitors can't open the portal, its files or admin", async ({
  page,
  request,
}) => {
  for (const path of ["/portal", "/portal/leads", "/admin/clients"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/sign-in/);
  }
  const csv = await request.get(`/portal/files/${a.id}/leads`, {
    maxRedirects: 0,
  });
  expect(csv.status()).not.toBe(200);
  expect(await csv.text()).not.toContain("Adaeze");
});
