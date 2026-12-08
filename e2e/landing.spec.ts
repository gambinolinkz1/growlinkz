import { expect, test } from "@playwright/test";

test.describe("landing page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("filters projects", async ({ page }) => {
    const work = page.locator("#work");
    const cards = work.getByRole("article");
    await expect(cards).toHaveCount(6);

    await work.getByRole("button", { name: "Websites" }).click();
    await expect(cards).toHaveCount(3);
    await expect(
      work.getByRole("heading", { name: "OrthoRoyal" }),
    ).toBeVisible();
    await expect(
      work.getByRole("heading", { name: "Donquixote FX" }),
    ).toHaveCount(0);

    await work.getByRole("button", { name: "Apps & backends" }).click();
    await expect(cards).toHaveCount(5);
    await expect(work.getByRole("heading", { name: "BopStore" })).toBeVisible();
    await expect(work.getByRole("heading", { name: "OrthoRoyal" })).toHaveCount(
      0,
    );
    await expect(
      work.getByRole("button", { name: "Apps & backends" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("switches service tabs", async ({ page }) => {
    const services = page.locator("#services");
    await services.getByRole("tab", { name: /Ads/ }).click();
    await expect(services.getByRole("tabpanel")).toContainText(
      "Lower cost per lead",
    );
  });

  test("applies the quarterly discount", async ({ page }) => {
    const pricing = page.locator("#pricing");
    await expect(pricing).toContainText("₦300k");
    await pricing.getByRole("button", { name: /Quarterly/ }).click();
    await expect(pricing).toContainText("₦270k");
    await expect(pricing).toContainText("₦135k");
    await expect(pricing).toContainText("₦495k");
    await expect(pricing).toContainText("Billed every 3 months");
  });

  test("opens an FAQ answer", async ({ page }) => {
    const faq = page.locator("#faq");
    await faq.getByRole("button", { name: "Who pays for the ads?" }).click();
    await expect(faq.getByText("directly to Meta and Google")).toBeVisible();
  });

  test("links to start, sign-in and real project sites", async ({ page }) => {
    await expect(
      page.getByRole("navigation", { name: "Main" }).getByRole("link", {
        name: "Start a business",
      }),
    ).toHaveAttribute("href", "/start");
    await expect(
      page.getByRole("link", { name: "Client login" }).first(),
    ).toHaveAttribute("href", "/sign-in");
    await expect(
      page.locator('a[href="https://www.verityhomes.ng"]'),
    ).toBeVisible();
    await expect(
      page.locator('a[href="https://www.orthoroyal.com.ng"]'),
    ).toBeVisible();
  });
});

test("fits a 390px screen without sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("audit form shows field errors for bad input", async ({ page }) => {
  await page.goto("/");
  const audit = page.locator("#audit");
  await audit.getByLabel("Business name or Instagram handle").fill("a");
  await audit.getByLabel("WhatsApp number").fill("12345");
  await audit.getByRole("button", { name: "Request my audit" }).click();

  await expect(
    audit.getByText("Enter your business name or Instagram handle."),
  ).toBeVisible();
  await expect(audit.getByText(/Enter a valid WhatsApp number/)).toBeVisible();
  await expect(audit.getByLabel("WhatsApp number")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(audit.getByLabel("WhatsApp number")).toHaveValue("12345");
});
