import { randomUUID } from "node:crypto";

import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import jsQR from "jsqr";
import { Client } from "pg";
import sharp from "sharp";

import { testCard } from "../src/lib/cards/test-config";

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

const item = (key: string) => ({ key, label: key, priceKobo: 1_000_000 });
const CARD = item("BUSINESS_CARD");
const LOGO = item("LOGO");
const CAC = item("CAC_BUSINESS_NAME");

async function createOrder(items: object[], status = "PAID") {
  const branding = !items.includes(CAC);
  const id = randomUUID();
  const { rows } = await sql(
    `INSERT INTO "Order" ("id", "customerName", "customerEmail", "customerPhone",
       "firstName", "backupName", "businessType", "description", "items",
       "totalKobo", "status", "termsVersion", "termsAcceptedAt", "updatedAt")
     VALUES ($1, 'Ada Obi', 'ada@example.com', '+2348031234567',
       'Crestgate Homes', $4, $5::"BusinessType", '', $2, 1000000,
       $3::"OrderStatus", 'test', now(), now())
     RETURNING "trackingToken"`,
    [
      id,
      JSON.stringify(items),
      status,
      branding ? null : "Keystone Homes",
      branding ? null : "BUSINESS_NAME",
    ],
  );
  return { id, tracker: `/start/track/${rows[0].trackingToken}` };
}

async function addDesign(
  table: "LogoDesign" | "BusinessCardDesign",
  orderId: string,
  status: string,
) {
  const card = testCard();
  await sql(
    `INSERT INTO "${table}" ("id", "orderId", "customerEmail", "config",
       "status", "files", "updatedAt")
     VALUES ($1, $2, 'ada@example.com', $3, $4::"LogoDesignStatus", $5, now())`,
    [
      randomUUID(),
      orderId,
      JSON.stringify(table === "LogoDesign" ? card.logo : card),
      status,
      JSON.stringify({ version: 1, files: [] }),
    ],
  );
}

async function expectAccessibleAndFits(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    results.violations.map((v) => [v.id, v.nodes[0]?.html.slice(0, 200)]),
  ).toEqual([]);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

const field = (page: Page, name: string | RegExp) =>
  page.getByRole("textbox", { name });

/** Reads the code off the screen, as a phone would. */
async function scan(page: Page) {
  const code = page.getByRole("img", { name: "QR code to test" });
  await code.scrollIntoViewIfNeeded();
  const { data, info } = await sharp(await code.screenshot())
    .resize(600)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data;
}

for (const width of [1440, 390]) {
  test(`makes a name-only card and takes it to an order at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/start/cards");

    // Says what's missing instead of saving half a card.
    await page.getByRole("button", { name: "Add to order" }).click();
    await expect(field(page, "Full name")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await field(page, "Business name").fill("Mama Ọlá Kitchen");
    // A stacked tone mark: says what to type rather than printing a gap.
    await field(page, "Full name").fill("Adébáyọ̀");
    await expect(page.getByText(/Use “ọ” instead/).first()).toBeVisible();
    await field(page, "Full name").fill("Ọlá Adébáyọ");
    await field(page, /^Job title/).fill("Head Chef");
    await field(page, /^Phone/).fill("12345");
    await field(page, /^Email/).fill("ola@example.com");
    await expect(page.locator("#card-phone-error")).toContainText(
      "Enter a valid phone number",
    );
    await field(page, /^Phone/).fill("08031234567");
    await field(page, /^Website/).fill("https://mamaola.com.ng/");

    const front = page.getByRole("img", { name: /^Front of the business/ });
    await expect(front.last().getByText("Ọlá Adébáyọ")).toBeVisible();
    await expect(front.last().getByText("+234 803 123 4567")).toBeVisible();
    await expect(front.last().locator("[data-watermark]")).toHaveCount(1);

    await expect.poll(() => scan(page)).toContain("FN:Ọlá Adébáyọ");
    await page.getByRole("button", { name: /^Chat on WhatsApp/ }).click();
    await field(page, /^First message/).fill("Hi, I got your card");
    await page.getByRole("button", { name: "Front", exact: true }).click();
    await expect
      .poll(() => scan(page))
      .toBe("https://wa.me/2348031234567?text=Hi%2C%20I%20got%20your%20card");

    for (const name of ["Modern split", "Bold colour", "Top band"]) {
      const design = page.getByRole("button", { name, exact: true });
      await design.click();
      await expect(design).toHaveAttribute("aria-pressed", "true");
    }
    await page.getByRole("button", { name: /^90 × 55 mm/ }).click();
    await expect(front.last()).toHaveAttribute("viewBox", "0 0 900 550");
    await expectAccessibleAndFits(page);

    await page.getByRole("button", { name: "Add to order" }).click();
    await page.waitForURL(/\/start\/cards\/order\?card=/);
    // The title arrives after the URL changes; axe fails a page without one.
    await expect(page).toHaveTitle("Order your business card · Growlinkz");
    const pay = page.getByRole("button", {
      name: "Pay securely with Paystack",
    });
    const whatsapp = page.getByRole("link", { name: /Order on WhatsApp/ });
    await expect(pay.or(whatsapp)).toBeVisible();
    if (await pay.isVisible()) {
      await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
        "ola@example.com",
      );
      await expect(page.getByText(/Printing isn’t included/)).toBeVisible();
      await expect(page.getByText(/can’t refund a card/)).toBeVisible();
      await expect(page.getByText(/fixed free/)).toBeVisible();
      await expect(page.getByText("Business card files")).toBeVisible();
      await expectAccessibleAndFits(page);
      await page.goBack();
    } else {
      expect(
        decodeURIComponent((await whatsapp.getAttribute("href"))!),
      ).toMatch(/\/start\/cards\?card=/);
      await expectAccessibleAndFits(page);
      await page.goBack();
    }
    // Back on the saved card, not an empty one.
    await expect(field(page, "Full name")).toHaveValue("Ọlá Adébáyọ");
  });
}

test("a card starts from the customer's logo", async ({ page }) => {
  const id = randomUUID();
  const { logo } = testCard();
  await sql(
    `INSERT INTO "LogoDesign" ("id", "config", "updatedAt") VALUES ($1, $2, now())`,
    [id, JSON.stringify(logo)],
  );
  await page.goto(`/start/cards?design=${id}`);
  await expect(page.getByRole("button", { name: "My logo" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel("Main colour", { exact: true })).toHaveValue(
    logo.primary,
  );
  await expect(
    page.getByRole("button", { name: "Montserrat" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("orders a card with its logo, under the terms for files", async ({
  page,
}) => {
  const key = process.env.PAYSTACK_SECRET_KEY ?? "";
  test.skip(!key.startsWith("sk_test_"), "needs a Paystack test key");
  // Stop at Paystack's door: no card is entered.
  await page.route("https://checkout.paystack.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Paystack</h1>" }),
  );
  const id = randomUUID();
  await sql(
    `INSERT INTO "BusinessCardDesign" ("id", "config", "updatedAt") VALUES ($1, $2, now())`,
    [id, JSON.stringify(testCard())],
  );
  await page.goto(`/start/cards/order?card=${id}`);
  await expect(page.getByText(/can’t refund a card once/)).toBeVisible();
  await expect(page.getByText(/can’t refund a logo once/)).toBeVisible();
  await expect(page.getByText(/CAC/)).toHaveCount(0);
  const email = `card-${randomUUID()}@example.com`;
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Phone (WhatsApp)").fill("0803 123 4567");
  const pay = page.getByRole("button", { name: "Pay securely with Paystack" });
  await pay.click();
  await expect(page.getByText(/accept the terms/)).toBeVisible();
  await page.getByRole("checkbox", { name: /I accept/ }).check();
  await pay.click();
  await page.waitForURL(/checkout\.paystack\.com/, { timeout: 30_000 });

  const { rows } = await sql(
    `SELECT o."id", o."items", o."termsVersion", o."businessType", p."reference"
     FROM "Order" o JOIN "Payment" p ON p."orderId" = o."id"
     WHERE o."customerEmail" = $1`,
    [email],
  );
  expect(rows).toHaveLength(1);
  expect(rows[0].items.map((sold: { key: string }) => sold.key)).toEqual([
    "LOGO",
    "BUSINESS_CARD",
  ]);
  expect(rows[0]).toMatchObject({
    businessType: null,
    termsVersion: expect.stringMatching(/^logo-.+\+cards-/),
  });

  // If it fails, they can go back to the same card.
  await sql(`UPDATE "Payment" SET "status" = 'FAILED' WHERE "orderId" = $1`, [
    rows[0].id,
  ]);
  await page.goto(`/start/order/success?reference=${rows[0].reference}`);
  await expect(page.getByText(/Your card is saved/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Try payment again" }),
  ).toHaveAttribute("href", /\/start\/cards\/order\?card=/);
});

test("cards bought with the order are made from the tracker", async ({
  page,
}) => {
  const order = await createOrder([CAC, LOGO, CARD]);
  await addDesign("LogoDesign", order.id, "DELIVERED");
  await page.goto(order.tracker);
  await page.getByRole("link", { name: "Make your card" }).click();
  await page.waitForURL(/\/cards$/);
  await expect(
    page.getByRole("button", { name: "Use this card" }),
  ).toBeEnabled();
  await expect(page.getByRole("button", { name: "My logo" })).toBeVisible();
  await expectAccessibleAndFits(page);
});

test("clean cards and downloads only after payment and delivery", async ({
  page,
}) => {
  const card = page.getByRole("img", { name: /of the business card/ });

  const making = await createOrder([LOGO, CARD]);
  await addDesign("BusinessCardDesign", making.id, "PAID");
  await page.goto(making.tracker);
  await expect(page.getByText(/preparing your files/)).toBeVisible();
  await expect(page.locator("[data-watermark]")).toHaveCount(2);
  // Nothing to register, so none of the CAC steps.
  await expect(page.getByText("Name filed with CAC")).toHaveCount(0);
  const file = (tracker: string) =>
    page.request.get(`${tracker}/cards/print-pdf`, { maxRedirects: 0 });
  expect((await file(making.tracker)).status()).toBe(404);
  // Already chosen, so the builder sends them back.
  await page.goto(`${making.tracker}/cards`);
  await page.waitForURL(making.tracker);

  for (const status of ["REFUNDED", "PENDING_PAYMENT"]) {
    const unpaid = await createOrder([LOGO, CARD], status);
    await addDesign("BusinessCardDesign", unpaid.id, "DELIVERED");
    await page.goto(unpaid.tracker);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(card).toHaveCount(0);
    expect((await file(unpaid.tracker)).status()).toBe(404);
  }

  const ready = await createOrder([LOGO, CARD]);
  await addDesign("BusinessCardDesign", ready.id, "DELIVERED");
  await page.goto(ready.tracker);
  await expect(card).toHaveCount(2);
  await expect(page.locator("[data-watermark]")).toHaveCount(0);
  await expectAccessibleAndFits(page);
});

test("a bad tracker link to the builder is a real 404", async ({ page }) => {
  const response = await page.goto(`/start/track/${"c".repeat(64)}/cards`);
  expect(response?.status()).toBe(404);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
});

test("the admin card screen needs a sign-in", async ({ page }) => {
  const order = await createOrder([LOGO, CARD]);
  await addDesign("BusinessCardDesign", order.id, "DELIVERED");
  expect(
    (
      await page.request.get(`/admin/orders/${order.id}/cards/print-pdf`)
    ).status(),
  ).toBe(404);
  await page.goto(`/admin/orders/${order.id}/cards`);
  await page.waitForURL(/sign-in/);
});
