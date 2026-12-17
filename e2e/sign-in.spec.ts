import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  for (const path of ["/sign-in", "/sign-up"]) {
    test(`${path} carries our brand at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const main = page.getByRole("main");
      await expect(
        main.getByRole("link", { name: "Growlinkz" }),
      ).toHaveAttribute("href", "/");
      await expect(
        main.getByText("Track orders, files and your growth in one place"),
      ).toBeVisible();
      await expect(main.getByRole("link", { name: "terms" })).toHaveAttribute(
        "href",
        "/terms",
      );
      await expect(
        main.getByRole("link", { name: "privacy policy" }),
      ).toHaveAttribute("href", "/privacy");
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
    });
  }
}
