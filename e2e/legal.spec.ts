import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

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

for (const width of [1440, 390]) {
  test(`privacy and terms read well at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [path, title] of [
      ["/privacy", "Privacy policy"],
      ["/terms", "Terms"],
    ]) {
      await page.goto(path);
      await expect(
        page.getByRole("heading", { level: 1, name: title }),
      ).toBeVisible();
      await expect(
        page.getByText("Draft — pending legal review"),
      ).toBeVisible();
      await expect(page.getByText(/^Last updated \d/)).toBeVisible();
      await expectAccessibleAndFits(page);
    }
  });
}

test("the privacy policy covers the Data Protection Act and NDPC", async ({
  page,
}) => {
  await page.goto("/privacy");
  const main = page.getByRole("main");
  await expect(main.getByText(/Stereolinkz Global Services Ltd/)).toBeVisible();
  await expect(main.getByText(/Data Protection Act 2023/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Nigeria Data Protection Commission/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "hello@growlinkz.com" }).first(),
  ).toHaveAttribute("href", "mailto:hello@growlinkz.com");
});

test("the terms show the refund rules checkout uses", async ({ page }) => {
  await page.goto("/terms");
  const refunds = page.locator("section", {
    has: page.getByRole("heading", { name: "Refunds" }),
  });
  await expect(refunds.getByRole("heading", { level: 3 })).toHaveText([
    "Registration",
    "Starter bundle",
    "Logo",
    "Business cards",
  ]);
  await expect(refunds.getByText(/file your backup free/)).toBeVisible();
  await expect(refunds.getByText(/refund a card once/)).toBeVisible();
});

test("the footer, sign-in, sign-up and sitemap link to both", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Footer" });
  await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute(
    "href",
    "/privacy",
  );
  await footer.getByRole("link", { name: "Terms" }).click();
  await expect(page).toHaveURL(/\/terms$/);
  // The footer's page links still lead back to the landing page.
  await page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "Pricing" })
    .click();
  await expect(page).toHaveURL(/\/#pricing$/);

  for (const path of ["/sign-in", "/sign-up"]) {
    await page.goto(path);
    await expect(page.getByRole("link", { name: "terms" })).toHaveAttribute(
      "href",
      "/terms",
    );
    await expect(
      page.getByRole("link", { name: "privacy policy" }),
    ).toHaveAttribute("href", "/privacy");
  }

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toMatch(/\/privacy<\/loc>/);
  expect(sitemap).toMatch(/\/terms<\/loc>/);
});
