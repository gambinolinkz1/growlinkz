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

const CAC = { key: "CAC_BUSINESS_NAME", label: "CAC", priceKobo: 6_000_000 };
const LOGO = { key: "LOGO", label: "Logo", priceKobo: 3_000_000 };

async function createOrder(items: object[], status = "PAID") {
  const id = randomUUID();
  const { rows } = await sql(
    `INSERT INTO "Order" ("id", "customerName", "customerEmail", "customerPhone",
       "firstName", "backupName", "businessType", "description", "items",
       "totalKobo", "status", "termsVersion", "termsAcceptedAt", "updatedAt")
     VALUES ($1, 'Ada Obi', 'ada@example.com', '+2348031234567',
       'Crestgate Homes', 'Keystone Homes', 'BUSINESS_NAME',
       'We sell and rent apartments', $2, 9000000, $3::"OrderStatus", 'test',
       now(), now())
     RETURNING "trackingToken"`,
    [id, JSON.stringify(items), status],
  );
  return { id, tracker: `/start/track/${rows[0].trackingToken}` };
}

async function addDesign(orderId: string, status: string) {
  const config = {
    version: 1,
    name: "Crestgate Homes",
    tagline: "",
    font: "montserrat",
    primary: "#1d2f5a",
    accent: "#c9a227",
    icon: "house",
    layout: "icon-left",
    shape: "circle",
    uppercase: false,
    letterSpacing: 0,
    iconGap: 0.22,
  };
  await sql(
    `INSERT INTO "LogoDesign" ("id", "orderId", "customerEmail", "config",
       "status", "files", "updatedAt")
     VALUES ($1, $2, 'ada@example.com', $3, $4::"LogoDesignStatus", $5, now())`,
    [
      randomUUID(),
      orderId,
      JSON.stringify(config),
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

/** Letters drawn wider than our font measurements would be cut off. */
async function expectTextFits(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const cutOff = await page.evaluate(() =>
    [...document.querySelectorAll<SVGTextElement>("svg[role=img] > text")]
      .filter((text) => {
        const box = text.getBBox();
        const { width } = text.ownerSVGElement!.viewBox.baseVal;
        return box.x < 0 || box.x + box.width > width;
      })
      .map((text) => text.textContent),
  );
  expect(cutOff).toEqual([]);
}

const ideas = (page: Page) => page.getByRole("button", { name: /^Edit idea/ });

async function drawIdeas(page: Page) {
  await page.getByRole("button", { name: "Show me logos" }).click();
  await expect(ideas(page)).toHaveCount(12, { timeout: 15_000 });
}

for (const width of [1440, 390]) {
  test(`designs a logo and takes it to an order at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/start/logo");
    await page.getByLabel("Business name").fill("Mama Ọlá Kitchen");
    await page
      .getByLabel("What does your business do?")
      .fill("We cook and deliver Nigerian food");
    await drawIdeas(page);
    await expect(page.locator("[data-watermark]")).toHaveCount(12);
    await expectTextFits(page);
    await page.getByRole("button", { name: "Show 12 more" }).click();
    await expect(ideas(page)).toHaveCount(24);
    await expectAccessibleAndFits(page);

    await ideas(page).first().click();
    await expect(
      page.getByRole("heading", { name: "Your logo", exact: true }),
    ).toBeFocused();
    await page.getByRole("button", { name: "Icon left", exact: true }).click();
    await page.getByLabel("Tagline on the logo").fill("Taste of home");
    await page.getByLabel("Main colour", { exact: true }).fill("#7a1f3d");
    await page.getByLabel(/^Icon: /).fill("pizza");
    await page.getByRole("button", { name: "Pizza", exact: true }).click();
    const shopSign = page.getByRole("img", { name: /on a shop sign/ });
    await expect(shopSign.getByText("TASTE OF HOME")).toBeVisible();
    await expect(shopSign.locator("[data-watermark]")).toHaveCount(1);
    await expectTextFits(page);
    await expectAccessibleAndFits(page);

    // No name check yet, so that comes first, with the logo kept.
    await page.getByRole("button", { name: "Add to order" }).click();
    await page.waitForURL(/\/start\?logo=/);
    await expect(page.getByText("Your logo is saved.")).toBeVisible();
    await page
      .getByRole("textbox", { name: "What does your business do?" })
      .fill("We cook and deliver Nigerian food");
    await page.getByLabel("Business type").selectOption("BUSINESS_NAME");
    await page
      .getByLabel("First choice", { exact: true })
      .fill("Mama Ola Kitchen");
    await page.getByLabel(/Backup name/).fill("Ola Home Kitchen");
    await page.getByRole("button", { name: "Check both names" }).click();
    await page
      .getByRole("link", { name: "Register it with us →" })
      .click({ timeout: 15_000 });
    await page.waitForURL(/\/start\/order\?check=.+&logo=/);

    const pay = page.getByRole("button", {
      name: "Pay securely with Paystack",
    });
    const whatsapp = page.getByRole("link", { name: /rder on WhatsApp/ });
    await expect(whatsapp).toBeVisible();
    if (await pay.isVisible()) {
      await expect(page.getByRole("checkbox", { name: /logo/i })).toBeChecked();
      await expect(
        page.getByRole("img", { name: "Mama Ọlá Kitchen logo" }),
      ).toBeVisible();
      await expectAccessibleAndFits(page);
    } else {
      // Without a Paystack key, the message links to the saved logo.
      expect(
        decodeURIComponent((await whatsapp.getAttribute("href"))!),
      ).toMatch(/\/start\/logo\?design=/);
    }
  });
}

test("says why a font can't be used, and refuses an empty name", async ({
  page,
}) => {
  await page.goto("/start/logo");
  await page.getByRole("button", { name: "Show me logos" }).click();
  await expect(page.getByText("Enter your business name.")).toBeVisible();
  await page.getByLabel("Business name").fill("公司");
  await page.getByRole("button", { name: "Show me logos" }).click();
  await expect(page.getByText(/None of our fonts can write/)).toBeVisible();
});

test("a logo bought with the order is chosen from the tracker", async ({
  page,
}) => {
  const order = await createOrder([CAC, LOGO]);
  await page.goto(order.tracker);
  await page.getByRole("link", { name: "Design your logo" }).click();
  await page.waitForURL(/\/logo$/);
  await expect(page.getByLabel("Business name")).toHaveValue("Crestgate Homes");
  await drawIdeas(page);
  await ideas(page).first().click();
  await expect(
    page.getByRole("button", { name: "Use this logo" }),
  ).toBeEnabled();
  await expectAccessibleAndFits(page);
});

test("clean logos and downloads only after payment and delivery", async ({
  page,
}) => {
  // Paid, files still being made.
  const making = await createOrder([CAC, LOGO]);
  await addDesign(making.id, "PAID");
  await page.goto(making.tracker);
  await expect(page.getByText(/preparing your files/)).toBeVisible();
  await expect(page.locator("[data-watermark]")).toHaveCount(1);
  expect((await page.request.get(`${making.tracker}/logo/svg`)).status()).toBe(
    404,
  );
  // Already chosen, so the builder sends them back.
  await page.goto(`${making.tracker}/logo`);
  await page.waitForURL(making.tracker);

  // Refunded after the files were made.
  const refunded = await createOrder([CAC, LOGO], "REFUNDED");
  await addDesign(refunded.id, "DELIVERED");
  await page.goto(refunded.tracker);
  await expect(page.getByText(/was refunded/)).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Crestgate Homes logo" }),
  ).toHaveCount(0);
  expect(
    (await page.request.get(`${refunded.tracker}/logo/svg`)).status(),
  ).toBe(404);

  const ready = await createOrder([CAC, LOGO]);
  await addDesign(ready.id, "DELIVERED");
  await page.goto(ready.tracker);
  await expect(
    page.getByRole("img", { name: "Crestgate Homes logo" }),
  ).toBeVisible();
  await expect(page.locator("[data-watermark]")).toHaveCount(0);
  await expectAccessibleAndFits(page);
});

test("a bad tracker link to the builder is a real 404", async ({ page }) => {
  const response = await page.goto(`/start/track/${"c".repeat(64)}/logo`);
  expect(response?.status()).toBe(404);
  expect(response?.headers()["x-robots-tag"]).toContain("noindex");
});

test("the admin logo screen needs a sign-in", async ({ page }) => {
  const order = await createOrder([CAC, LOGO]);
  await addDesign(order.id, "DELIVERED");
  expect(
    (await page.request.get(`/admin/orders/${order.id}/logo/svg`)).status(),
  ).toBe(404);
  await page.goto(`/admin/orders/${order.id}/logo`);
  await page.waitForURL(/sign-in/);
});
