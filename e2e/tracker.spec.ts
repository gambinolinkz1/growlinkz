import { randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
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

/** A paid order waiting for documents, with one public and one internal update. */
async function createTrackedOrder() {
  const id = randomUUID();
  const { rows } = await sql(
    `INSERT INTO "Order" ("id", "customerName", "customerEmail", "customerPhone",
       "firstName", "backupName", "businessType", "description", "items",
       "totalKobo", "status", "termsVersion", "termsAcceptedAt", "updatedAt")
     VALUES ($1, 'Ada Obi', 'ada@example.com', '+2348031234567',
       'Crestgate Homes', 'Keystone Homes', 'BUSINESS_NAME', 'We sell homes',
       '[{"key":"CAC_BUSINESS_NAME","label":"CAC business name","priceKobo":6000000}]',
       6000000, 'DOCUMENTS_NEEDED', 'test', now(), now())
     RETURNING "trackingToken", "number"`,
    [id],
  );
  await sql(
    `INSERT INTO "Payment" ("id", "orderId", "reference", "amountKobo", "status",
       "paidAt", "updatedAt")
     VALUES ($1, $2, $3, 6000000, 'PAID', '2026-12-04T09:31:00Z', now())`,
    [randomUUID(), id, `gl-${randomUUID()}`],
  );
  await sql(
    `INSERT INTO "OrderUpdate" ("id", "orderId", "kind", "status", "message",
       "public", "createdAt")
     VALUES ($1, $3, 'STATUS', 'DOCUMENTS_NEEDED',
       'Please upload your documents.', true, '2026-12-04T13:05:00Z'),
       ($2, $3, 'NOTE', NULL, 'Internal: call after 5pm', false,
       '2026-12-04T13:06:00Z')`,
    [randomUUID(), randomUUID(), id],
  );
  return {
    token: String(rows[0].trackingToken),
    number: Number(rows[0].number),
  };
}

test("shows progress by the private link, with public updates only", async ({
  page,
}) => {
  const order = await createTrackedOrder();
  const response = await page.goto(`/start/track/${order.token}`);
  expect(response?.status()).toBe(200);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");

  await expect(
    page.getByRole("heading", { level: 1, name: "Crestgate Homes" }),
  ).toBeVisible();
  await expect(page.locator('li[aria-current="step"]')).toContainText(
    "Documents needed",
  );
  // Stored 09:31 UTC, shown in Lagos time.
  await expect(page.getByText("4 Dec, 10:31")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "What we need from you" }),
  ).toBeVisible();
  await expect(page.getByText("Please upload your documents.")).toBeVisible();
  await expect(page.getByText("Internal: call after 5pm")).toHaveCount(0);

  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test("a bad tracker link is a real 404 that search engines skip", async ({
  page,
}) => {
  for (const path of [
    "/start/track/12",
    "/start/track/GL-0001",
    `/start/track/${"c".repeat(64)}`,
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    expect(response?.headers()["x-robots-tag"], path).toContain("noindex");
    await expect(page.getByText("This page could not be found.")).toBeVisible();
  }
});

test("the order number never opens the tracker", async ({ page }) => {
  const order = await createTrackedOrder();
  const response = await page.goto(`/start/track/${order.number}`);
  expect(response?.status()).toBe(404);
});
