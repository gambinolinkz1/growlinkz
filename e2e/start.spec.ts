import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(
    results.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => n.target.join(" ")),
    })),
  ).toEqual([]);
}

test("checks two names and shows guidance labels", async ({ page }) => {
  await page.goto("/start");
  await expect(
    page.getByRole("heading", { level: 1, name: "Find and check your business name" }),
  ).toBeVisible();

  await page
    .getByLabel("What does your business do?")
    .fill("We sell and rent apartments in Lekki and Ajah");
  await page.getByLabel("Business type").selectOption("LTD");
  await page.getByLabel("First choice", { exact: true }).fill("Crestgate Homes Limited");
  await page.getByLabel(/Backup name/).fill("Nestwell Homes Limited");
  await page.getByRole("button", { name: "Check both names" }).click();

  const results = page.getByRole("region", { name: "Check results" });
  await expect(results.getByRole("heading", { name: "Crestgate Homes Limited", exact: true })).toBeVisible();
  await expect(results.getByText("Looks clear")).toBeVisible();
  await expect(results.getByText("Taken", { exact: true }).first()).toBeVisible();
  await expect(results.getByText("Test data.")).toBeVisible();
  await expect(results.getByText("SCUML required")).toBeVisible();
  await expect(results.getByText("Real estate agents", { exact: true })).toBeVisible();
  await expect(
    results.getByText("Guidance only. Our lawyer confirms before anything is filed."),
  ).toBeVisible();
  await expect(results.getByText(/Pre-check only/).first()).toBeVisible();
  await expect(
    results.getByRole("link", { name: "Register it with us →" }),
  ).toHaveAttribute("href", "/start/order");
});

test("shows field errors for missing input", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Check both names" }).click();
  await expect(page.getByText("Tell us in a few words what your business does.")).toBeVisible();
  await expect(page.getByLabel("First choice", { exact: true })).toHaveAttribute("aria-invalid", "true");
});

test("suggests names and fills first choice then backup", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("tab", { name: "Suggest names for me" }).click();
  await page
    .getByLabel("What does your business do?")
    .fill("We sell and rent apartments in Lekki");
  await page.getByRole("button", { name: "Premium" }).click();
  await page.getByRole("button", { name: "Suggest names" }).click();

  const ideas = page.getByRole("list").getByRole("button");
  await expect(ideas.first()).toBeVisible();
  const firstIdea = (await ideas.nth(0).locator("span span").first().textContent()) ?? "";
  const secondIdea = (await ideas.nth(1).locator("span span").first().textContent()) ?? "";
  await ideas.nth(0).click();
  await ideas.nth(1).click();
  await expect(page.getByLabel("First choice", { exact: true })).toHaveValue(firstIdea);
  await expect(page.getByLabel(/Backup name/)).toHaveValue(secondIdea);
  await expect(ideas.nth(0)).toHaveAttribute("aria-pressed", "true");
});

for (const width of [1440, 390]) {
  test(`/start has no axe violations at ${width}px, before and after a check`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/start");
    await expectNoAxeViolations(page);

    await page.getByLabel("What does your business do?").fill("Car dealer in Ikeja");
    await page.getByLabel("First choice", { exact: true }).fill("Keystone Motors Limited");
    await page.getByLabel(/Backup name/).fill("Crestgate Motors Limited");
    await page.getByRole("button", { name: "Check both names" }).click();
    await expect(page.getByText("SCUML CHECK")).toBeVisible();
    await expectNoAxeViolations(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
