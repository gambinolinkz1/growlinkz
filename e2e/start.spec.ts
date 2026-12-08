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

/** Domain lookups may use their full 5 s timeout before results show. */
async function checkBothNames(page: Page) {
  await page.getByRole("button", { name: "Check both names" }).click();
  await expect(
    page.getByRole("heading", { name: /^Ready to register/ }),
  ).toBeVisible({ timeout: 15_000 });
}

test("checks two names against the rules and shows a matched SCUML card", async ({
  page,
}) => {
  await page.goto("/start");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Find and check your business name",
    }),
  ).toBeVisible();

  await page
    .getByLabel("What does your business do?")
    .fill("We sell and rent apartments in Lekki and Ajah");
  await page.getByLabel("Business type").selectOption("LTD");
  await page
    .getByLabel("First choice", { exact: true })
    .fill("Crestgate Homes Limited");
  await page.getByLabel(/Backup name/).fill("Federal Homes Limited");
  await checkBothNames(page);

  const results = page.getByRole("region", { name: "Check results" });
  await expect(
    results.getByRole("heading", {
      name: "Crestgate Homes Limited",
      exact: true,
    }),
  ).toBeVisible();
  await expect(results.getByText("Follows naming rules")).toBeVisible();
  await expect(results.getByText("Needs attention")).toBeVisible();
  await expect(
    results.getByText(/“federal” is a restricted word/),
  ).toBeVisible();
  await expect(results.getByText(/We haven’t checked CAC yet/)).toHaveCount(2);
  await expect(results.getByText(/available/i)).toHaveCount(0);
  await expect(
    results.getByRole("heading", {
      name: "Your business is likely to need a SCUML certificate (category: Real estate dealers, developers, agents and brokers).",
    }),
  ).toBeVisible();
  await expect(
    results.getByText(
      "Banks ask for it to open a business account. SCUML is free; we handle the filing.",
    ),
  ).toBeVisible();
  await expect(
    results.getByRole("link", { name: /^@crestgate/ }),
  ).toHaveAttribute("href", "https://www.instagram.com/crestgate/");
  // Both name cards and the SCUML card carry the guidance label.
  await expect(
    results.getByText("Pre-check only — confirmed by CAC / our lawyer."),
  ).toHaveCount(3);
  await expect(
    results.getByRole("link", { name: "Register it with us →" }),
  ).toHaveAttribute("href", /^\/start\/order\?check=[\w-]+$/);
  // WhatsApp stays as the second way to order, with the names filled in.
  const whatsapp = results.getByRole("link", { name: /Or order on WhatsApp/ });
  await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\//);
  const text = new URL(
    (await whatsapp.getAttribute("href")) ?? "",
  ).searchParams.get("text");
  expect(text).toContain("First choice: Crestgate Homes Limited");
  expect(text).toContain("Backup name: Federal Homes Limited");
  expect(text).toContain("Business type: Private limited company (Ltd)");
});

test("shows no SCUML card when no category matches", async ({ page }) => {
  await page.goto("/start");
  await page
    .getByLabel("What does your business do?")
    .fill("We sell sneakers online");
  await page.getByLabel("Business type").selectOption("BUSINESS_NAME");
  await page.getByLabel("First choice", { exact: true }).fill("Sweetcrumb");
  await page.getByLabel(/Backup name/).fill("Sweetcrumb Bakes");
  await checkBothNames(page);

  const results = page.getByRole("region", { name: "Check results" });
  await expect(results.getByText(/needs more than one word/)).toBeVisible();
  await expect(results.getByText("Follows naming rules")).toBeVisible();
  await expect(results.getByText(/SCUML/)).toHaveCount(0);
});

test("copies the name and links to CAC's own search", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/start");
  await page
    .getByLabel("What does your business do?")
    .fill("We bake birthday cakes");
  await page
    .getByLabel("First choice", { exact: true })
    .fill("Sweetcrumb Bakes Ltd");
  await page.getByLabel(/Backup name/).fill("Crumbly Bakes Ltd");
  await checkBothNames(page);

  await page
    .getByRole("button", { name: /^Copy name\s+Sweetcrumb Bakes Ltd$/ })
    .click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    "Sweetcrumb Bakes Ltd",
  );
  const link = page.getByRole("link", { name: /Search CAC yourself/ }).first();
  await expect(link).toHaveAttribute("href", "https://search.cac.gov.ng");
  await expect(link).toHaveAttribute("target", "_blank");
});

test("shows field errors for missing input", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("button", { name: "Check both names" }).click();
  await expect(
    page.getByText("Tell us in a few words what your business does."),
  ).toBeVisible();
  await expect(
    page.getByLabel("First choice", { exact: true }),
  ).toHaveAttribute("aria-invalid", "true");
});

test("suggests names and fills first choice then backup", async ({ page }) => {
  await page.goto("/start");
  await page.getByRole("tab", { name: "Suggest names for me" }).click();
  await page
    .getByLabel("What does your business do?")
    .fill("We sell and rent apartments in Lekki");
  await page.getByRole("button", { name: "Premium" }).click();
  await page.getByRole("button", { name: "Suggest names" }).click();

  // Name ideas need an AI key; without one the page says so and the rest
  // of the tool keeps working.
  const ideas = page.getByRole("list").getByRole("button");
  const unavailable = page.getByText("Name ideas aren’t available right now.", {
    exact: false,
  });
  await expect(ideas.first().or(unavailable)).toBeVisible({ timeout: 30_000 });
  if (await unavailable.isVisible()) return;

  await expect(page.getByText(/\d+\/10/).first()).toBeVisible();
  const firstIdea =
    (await ideas.nth(0).locator("span span").first().textContent()) ?? "";
  const secondIdea =
    (await ideas.nth(1).locator("span span").first().textContent()) ?? "";
  await ideas.nth(0).click();
  await ideas.nth(1).click();
  await expect(page.getByLabel("First choice", { exact: true })).toHaveValue(
    firstIdea,
  );
  await expect(page.getByLabel(/Backup name/)).toHaveValue(secondIdea);
  await expect(ideas.nth(0)).toHaveAttribute("aria-pressed", "true");
  await expect(
    page
      .getByRole("tabpanel")
      .getByText("Pre-check only — confirmed by CAC / our lawyer."),
  ).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`/start has no axe violations at ${width}px, before and after a check`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/start");
    await expectNoAxeViolations(page);

    await page
      .getByLabel("What does your business do?")
      .fill("Car dealer in Ikeja");
    await page
      .getByLabel("First choice", { exact: true })
      .fill("Keystone Motors Limited");
    await page.getByLabel(/Backup name/).fill("Crestgate Motors Limited");
    await checkBothNames(page);
    await expect(page.getByText("SCUML CHECK")).toBeVisible();
    await expectNoAxeViolations(page);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
}
