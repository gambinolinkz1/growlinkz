import { createHmac, randomUUID } from "node:crypto";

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

const PAYSTACK_KEY = process.env.PAYSTACK_SECRET_KEY ?? "";
const needsPaystack = "needs a Paystack test key in .env.test";
const canPay = PAYSTACK_KEY.startsWith("sk_test_");

const CONFIG = {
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

/** What "Add to order" saves. */
async function createDraft() {
  const id = randomUUID();
  await sql(
    `INSERT INTO "LogoDesign" ("id", "config", "updatedAt") VALUES ($1, $2, now())`,
    [id, JSON.stringify(CONFIG)],
  );
  return id;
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

/** A charge.success signed with the test key, as Paystack sends it. */
async function sendCharge(page: Page, reference: string, amount: number) {
  const body = JSON.stringify({
    event: "charge.success",
    data: { status: "success", reference, amount, currency: "NGN" },
  });
  // The status isn't checked: without Inngest keys the payment is saved, then
  // queueing the emails fails and we answer 500 so that Paystack retries.
  await page.request.post("/api/paystack/webhook", {
    data: body,
    headers: {
      "content-type": "application/json",
      "x-paystack-signature": createHmac("sha512", PAYSTACK_KEY)
        .update(body)
        .digest("hex"),
    },
  });
}

async function findOrderFor(email: string) {
  const { rows } = await sql(
    `SELECT o."id", o."status", o."items", o."backupName", o."businessType",
       o."nameCheckId", o."firstName", o."totalKobo", o."trackingToken",
       p."reference"
     FROM "Order" o JOIN "Payment" p ON p."orderId" = o."id"
     WHERE o."customerEmail" = $1`,
    [email],
  );
  expect(rows).toHaveLength(1);
  return rows[0];
}

const steps = (page: Page) =>
  page.getByRole("region", { name: "Progress" }).getByRole("listitem");

for (const width of [1440, 390]) {
  test(`orders a logo on its own, from checkout to files, at ${width}px`, async ({
    page,
  }) => {
    test.skip(!canPay, needsPaystack);
    test.setTimeout(90_000);
    await page.setViewportSize({ width, height: 900 });
    // Stop at Paystack's door: no card is entered.
    await page.route("https://checkout.paystack.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<h1>Paystack</h1>" }),
    );

    await page.goto(`/start/order?logo=${await createDraft()}`);
    await expect(
      page.getByRole("heading", { level: 1, name: "Order your logo" }),
    ).toBeVisible();
    await expect(page.getByLabel("Business name")).toHaveValue(
      "Crestgate Homes",
    );
    const prices = page.getByRole("region", { name: "Price breakdown" });
    await expect(prices.locator("dt")).toHaveText([/logo/i, "Total"]);
    // Nothing to pick, and only the logo's terms.
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByText(/file your backup|CAC decides/)).toHaveCount(0);
    await expect(page.getByText(/refund a logo/)).toBeVisible();
    await expect(page.getByText(/fixed free/)).toBeVisible();
    await expectAccessibleAndFits(page);

    const pay = page.getByRole("button", {
      name: "Pay securely with Paystack",
    });
    await page.getByLabel("Business name").fill("");
    await pay.click();
    await expect(page.getByText("Enter your business name.")).toBeVisible();

    const email = `logo-${randomUUID()}@example.com`;
    await page.getByLabel("Business name").fill("Crestgate Homes Lekki");
    await page.getByLabel("Contact name").fill("Ada Obi");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Phone (WhatsApp)").fill("0803 123 4567");
    await page.getByRole("checkbox", { name: /I accept/ }).check();
    await pay.click();
    await page.waitForURL(/checkout\.paystack\.com/, { timeout: 30_000 });

    const order = await findOrderFor(email);
    expect(order).toMatchObject({
      status: "PENDING_PAYMENT",
      firstName: "Crestgate Homes Lekki",
      backupName: null,
      businessType: null,
      nameCheckId: null,
    });
    expect(order.items.map((item: { key: string }) => item.key)).toEqual([
      "LOGO",
    ]);

    await sendCharge(page, order.reference, order.totalKobo);
    expect((await findOrderFor(email)).status).toBe("PAID");

    await page.goto(`/start/order/success?reference=${order.reference}`);
    await expect(
      page.getByRole("heading", { name: "Payment received" }),
    ).toBeVisible();
    await expect(
      page.getByRole("listitem").filter({ hasText: "Files ready" }),
    ).toBeVisible();
    await expect(page.getByText(/lawyer|CAC|documents/i)).toHaveCount(0);

    await page.getByRole("link", { name: "Track your order" }).click();
    await page.waitForURL(/\/start\/track\//);
    await expect(
      page.getByRole("heading", { level: 1, name: "Crestgate Homes Lekki" }),
    ).toBeVisible();
    await expect(steps(page)).toHaveCount(2);
    await expect(steps(page).first()).toContainText("Paid");
    await expect(steps(page).last()).toContainText("Files ready");
    await expect(page.getByText(/preparing your files/)).toBeVisible();
    await expect(page.getByRole("main").getByText(/CAC|lawyer/i)).toHaveCount(
      0,
    );
    await expectAccessibleAndFits(page);

    // What make-logo-files saves (it needs Inngest and R2).
    await sql(
      `UPDATE "LogoDesign" SET "status" = 'DELIVERED',
         "files" = '{"version":1,"files":[]}' WHERE "orderId" = $1`,
      [order.id],
    );
    await sql(`UPDATE "Order" SET "status" = 'COMPLETED' WHERE "id" = $1`, [
      order.id,
    ]);
    await sql(
      `INSERT INTO "OrderUpdate" ("id", "orderId", "kind", "status", "message",
         "public") VALUES ($1, $2, 'STATUS', 'COMPLETED',
         'Your logo files are ready to download.', true)`,
      [randomUUID(), order.id],
    );
    await page.reload();
    await expect(steps(page).filter({ hasText: "(done)" })).toHaveCount(2);
    await expect(page.locator("[data-watermark]")).toHaveCount(0);
    await expectAccessibleAndFits(page);
  });
}

test("a wrong amount never marks a logo-only order paid", async ({ page }) => {
  test.skip(!canPay, needsPaystack);
  const id = randomUUID();
  const reference = `gl-${randomUUID()}`;
  await sql(
    `INSERT INTO "Order" ("id", "customerName", "customerEmail", "customerPhone",
       "firstName", "description", "items", "totalKobo", "termsVersion",
       "termsAcceptedAt", "updatedAt")
     VALUES ($1, 'Ada Obi', $2, '+2348031234567', 'Crestgate Homes', '',
       '[{"key":"LOGO","label":"Logo","priceKobo":3000000}]', 3000000, 'test',
       now(), now())`,
    [id, `${id}@example.com`],
  );
  await sql(
    `INSERT INTO "Payment" ("id", "orderId", "reference", "amountKobo", "updatedAt")
     VALUES ($1, $2, $3, 3000000, now())`,
    [randomUUID(), id, reference],
  );
  await sendCharge(page, reference, 100);
  expect((await findOrderFor(`${id}@example.com`)).status).toBe(
    "PENDING_PAYMENT",
  );
  await page.goto(`/start/order/success?reference=${reference}`);
  await expect(
    page.getByRole("heading", { name: "We’re checking your payment" }),
  ).toBeVisible();
});

test("registering too is optional, and runs the name check then", async ({
  page,
}) => {
  test.skip(!canPay, needsPaystack);
  test.setTimeout(60_000);
  const logo = await createDraft();
  await page.goto(`/start/order?logo=${logo}`);
  await page
    .getByRole("link", { name: "Also register this business with CAC" })
    .click();
  await page.waitForURL(`**/start?logo=${logo}`);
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

  await expect(
    page.getByRole("heading", { level: 1, name: "Register Mama Ola Kitchen" }),
  ).toBeVisible();
  await expect(page.getByRole("checkbox", { name: /logo/i })).toBeChecked();
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(1);
  await expect(page.getByText(/file your backup free/)).toBeVisible();

  // And back to the logo alone.
  await page
    .getByRole("link", { name: "Order only the logo, without registering" })
    .click();
  await page.waitForURL(`**/start/order?logo=${logo}`);
  await expect(
    page.getByRole("heading", { level: 1, name: "Order your logo" }),
  ).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`shows and stores the terms of everything on the order, at ${width}px`, async ({
    page,
  }) => {
    test.skip(!canPay, needsPaystack);
    await page.setViewportSize({ width, height: 900 });
    await page.route("https://checkout.paystack.com/**", (route) =>
      route.fulfill({ contentType: "text/html", body: "<h1>Paystack</h1>" }),
    );
    const check = randomUUID();
    await sql(
      `INSERT INTO "NameCheck" ("id", "description", "businessType", "firstName",
         "backupName", "rulesResult")
       VALUES ($1, 'We sell houses', 'BUSINESS_NAME', 'Crestgate Homes',
         'Keystone Homes', '{"first":{"passed":true},"backup":{"passed":true}}')`,
      [check],
    );
    await page.goto(`/start/order?check=${check}`);
    const terms = page.locator("section", {
      has: page.getByRole("heading", { name: "Terms and refunds" }),
    });
    const accept = terms.getByRole("checkbox");
    const titles = terms.getByRole("heading", { level: 3 });

    // Accepting the registration's terms isn't accepting the logo's.
    await expect(terms.getByText(/file your backup free/)).toBeVisible();
    await expect(titles).toHaveCount(0);
    await accept.check();
    await page.getByRole("checkbox", { name: /^Logo/ }).check();
    await expect(titles).toHaveText(["Registration", "Logo"]);
    await expect(accept).not.toBeChecked();

    await page.getByRole("radio", { name: /Starter/ }).check();
    await expect(titles).toHaveText([
      "Starter bundle",
      "Registration",
      "Logo",
      "Business cards",
    ]);
    await expect(terms.getByText(/follows its own refund rule/)).toBeVisible();
    await expect(terms.getByText(/refund a card once/)).toBeVisible();
    // The full terms open in a new tab, so the form stays filled in.
    await expect(terms.getByRole("link", { name: /^terms/ })).toHaveAttribute(
      "target",
      "_blank",
    );
    await expect(
      terms.getByRole("link", { name: /^privacy policy/ }),
    ).toHaveAttribute("href", "/privacy");
    const email = `terms-${randomUUID()}@example.com`;
    await page.getByLabel("Full name").fill("Ada Obi");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Phone (WhatsApp)").fill("0803 123 4567");
    const pay = page.getByRole("button", {
      name: "Pay securely with Paystack",
    });
    await pay.click();
    await expect(
      terms.getByText("Please accept the terms to continue."),
    ).toBeVisible();
    await accept.check();
    await expectAccessibleAndFits(page);
    await pay.click();
    await page.waitForURL(/checkout\.paystack\.com/, { timeout: 30_000 });
    const { rows } = await sql(
      `SELECT "termsVersion", "items" FROM "Order" WHERE "customerEmail" = $1`,
      [email],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].termsVersion).toMatch(
      /^bundle-[\d-]+\+[\d-]+\+logo-.+\+cards-/,
    );
    const [bundle] = rows[0].items;
    expect(bundle.parts.map((part: { key: string }) => part.key)).toEqual([
      "CAC_BUSINESS_NAME",
      "LOGO",
      "BUSINESS_CARD",
    ]);
    expect(
      bundle.parts.reduce(
        (sum: number, part: { priceKobo: number }) => sum + part.priceKobo,
        0,
      ),
    ).toBe(bundle.priceKobo);
  });
}

test("a logo link that doesn't work says so", async ({ page }) => {
  await page.goto(`/start/order?logo=${randomUUID()}`);
  await expect(
    page.getByRole("heading", { name: "We can’t find that logo" }),
  ).toBeVisible();
});
