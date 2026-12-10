import { randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { Client } from "pg";

/** The test database only: playwright.config.ts loads .env.test. */
async function sql(text: string, values: unknown[]) {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    return await client.query(text, values);
  } finally {
    await client.end();
  }
}

async function createOrder(status = "PENDING_PAYMENT") {
  const id = randomUUID();
  const reference = `gl-${randomUUID()}`;
  const inserted = await sql(
    `INSERT INTO "Order" ("id", "customerName", "customerEmail", "customerPhone",
       "firstName", "backupName", "businessType", "description", "items",
       "totalKobo", "status", "termsVersion", "termsAcceptedAt", "updatedAt")
     VALUES ($1, 'Ada Obi', 'ada@example.com', '+2348031234567',
       'Crestgate Homes', 'Keystone Homes', 'BUSINESS_NAME', 'We sell homes',
       '[{"key":"CAC_BUSINESS_NAME","label":"CAC","priceKobo":6000000}]',
       6000000, $2::"OrderStatus", 'test', now(), now())
     RETURNING "trackingToken"`,
    [id, status],
  );
  await sql(
    `INSERT INTO "Payment" ("id", "orderId", "reference", "amountKobo", "updatedAt")
     VALUES ($1, $2, $3, 6000000, now())`,
    [randomUUID(), id, reference],
  );
  return {
    id,
    trackingToken: String(inserted.rows[0].trackingToken),
    url: `/start/order/success?reference=${reference}`,
  };
}

/** What the webhook does. */
async function markPaid(id: string) {
  await sql(`UPDATE "Payment" SET "status" = 'PAID' WHERE "orderId" = $1`, [
    id,
  ]);
  await sql(`UPDATE "Order" SET "status" = 'PAID' WHERE "id" = $1`, [id]);
}

function countPolls(page: Page) {
  const polls = { count: 0 };
  page.on("request", (request) => {
    if (request.url().includes("/api/orders/payment-state")) polls.count += 1;
  });
  return polls;
}

async function expectAccessibleAndFits(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

const heading = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });

test.use({ viewport: { width: 360, height: 740 } });

test("confirms, celebrates once paid, and stops polling", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const order = await createOrder();
  const polls = countPolls(page);
  await page.goto(order.url);
  await expect(heading(page, "Confirming your payment…")).toBeVisible();
  await expectAccessibleAndFits(page);

  await markPaid(order.id);
  await expect(heading(page, "Payment received")).toBeVisible({
    timeout: 10_000,
  });
  await expect(page.locator("canvas")).toBeAttached();
  await expect(page.getByText("₦60,000")).toBeVisible();
  await expect(page.locator('li[aria-current="step"]')).toContainText(
    "Lawyer reviews your names",
  );
  await expect(
    page.getByRole("link", { name: "Track your order" }),
  ).toHaveAttribute("href", `/start/track/${order.trackingToken}`);

  await page.getByRole("button", { name: "Copy order number" }).click();
  await expect(page.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /^GL-\d{4,}$/,
  );

  const settled = polls.count;
  await page.waitForTimeout(5_000);
  expect(polls.count).toBe(settled);
  // The burst removes its own canvas when it ends.
  await expect(page.locator("canvas")).toHaveCount(0);
  await expectAccessibleAndFits(page);

  // Coming back to the page doesn't celebrate again.
  await page.reload();
  await expect(heading(page, "Payment received")).toBeVisible();
  await page.waitForTimeout(1_000);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("reduced motion shows the paid state at once, without confetti", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const order = await createOrder();
  await markPaid(order.id);
  await page.goto(order.url);
  await expect(heading(page, "Payment received")).toBeVisible();

  // Every delay is removed too, so the last step doesn't wait its turn.
  const longest = await page.evaluate(() =>
    Math.max(
      ...[...document.querySelectorAll("main *")].map((element) => {
        const style = getComputedStyle(element);
        return (
          parseFloat(style.animationDelay) + parseFloat(style.animationDuration)
        );
      }),
    ),
  );
  expect(longest).toBeLessThan(0.01);
  await page.waitForTimeout(1_200);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("a cancelled order offers another try and doesn't poll", async ({
  page,
}) => {
  const order = await createOrder("CANCELLED");
  const polls = countPolls(page);
  await page.goto(order.url);
  await expect(heading(page, "Your payment didn’t go through")).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Try payment again" }),
  ).toHaveAttribute("href", "/start");
  await expectAccessibleAndFits(page);
  await page.waitForTimeout(3_000);
  expect(polls.count).toBe(0);
});

test("after a minute it says we'll email, with WhatsApp", async ({ page }) => {
  const order = await createOrder();
  await page.clock.install();
  await page.goto(order.url);
  await expect(heading(page, "Confirming your payment…")).toBeVisible();
  for (let i = 0; i < 40; i++) {
    await page.clock.runFor(2_000);
    await page.waitForTimeout(50); // lets the real request finish
  }
  await expect(heading(page, /^Still confirming/)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: /WhatsApp/ }),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\//);
});
