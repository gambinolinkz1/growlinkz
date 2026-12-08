import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("asks for names first when there is no name check", async ({ page }) => {
  for (const url of ["/start/order", "/start/order?check=unknown"]) {
    await page.goto(url);
    await expect(
      page.getByRole("heading", { name: "Check your names first" }),
    ).toBeVisible();
  }
  await expect(
    page.getByRole("link", { name: "Check my names" }),
  ).toHaveAttribute("href", "/start");
});

test("doesn't confirm a payment it doesn't know", async ({ page }) => {
  await page.goto("/start/order/success?reference=made-up");
  await expect(
    page.getByRole("heading", { name: "We can’t find that order" }),
  ).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`order page is prefilled from the name check at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/start");
    await page
      .getByLabel("What does your business do?")
      .fill("We sell and rent apartments in Lekki");
    await page.getByLabel("Business type").selectOption("BUSINESS_NAME");
    await page
      .getByLabel("First choice", { exact: true })
      .fill("Crestgate Homes");
    await page.getByLabel(/Backup name/).fill("Keystone Homes");
    await page.getByRole("button", { name: "Check both names" }).click();
    await page
      .getByRole("link", { name: "Register it with us →" })
      .click({ timeout: 15_000 });
    await expect(
      page.getByRole("heading", { level: 1, name: "Register Crestgate Homes" }),
    ).toBeVisible();

    // Without a Paystack key the page offers WhatsApp instead of the form.
    const pay = page.getByRole("button", {
      name: "Pay securely with Paystack",
    });
    const whatsapp = page.getByRole("link", { name: /rder on WhatsApp/ });
    await expect(whatsapp).toBeVisible();
    if (await pay.isVisible()) {
      await expect(page.getByText("Backup name: Keystone Homes")).toBeVisible();
      const scuml = page.getByRole("checkbox", { name: /SCUML/ });
      await expect(scuml).toBeChecked();
      const total = page
        .getByRole("region", { name: "Price breakdown" })
        .locator("dd")
        .last();
      const before = await total.textContent();
      await scuml.uncheck();
      await expect(total).not.toHaveText(before ?? "");

      await pay.click();
      await expect(
        page.getByText("Please check the highlighted fields."),
      ).toBeVisible();
      await expect(page.getByLabel("Full name")).toHaveAttribute(
        "aria-invalid",
        "true",
      );
    }

    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
