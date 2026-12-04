import { expect, test } from "@playwright/test";

// NEXT_PUBLIC_* IDs are inlined at build time, so this only runs against a
// build made with test IDs: E2E_ANALYTICS=1 after building with
// NEXT_PUBLIC_GA4_ID / NEXT_PUBLIC_META_PIXEL_ID set.
test.skip(!process.env.E2E_ANALYTICS, "needs a build with analytics IDs");

const TRACKERS =
  /googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|facebook\.com\/tr/;

test("loads GA4 and Meta Pixel only after consent", async ({ page }) => {
  const hits: string[] = [];
  await page.route(TRACKERS, (route) => {
    hits.push(route.request().url());
    return route.fulfill({ status: 204, body: "" });
  });

  await page.goto("/");
  const banner = page.getByRole("region", { name: "Cookie choice" });
  await expect(banner).toBeVisible();
  await page.waitForTimeout(1500);
  expect(hits).toEqual([]);
  expect(await page.evaluate(() => typeof window.gtag)).toBe("undefined");
  expect(await page.evaluate(() => typeof window.fbq)).toBe("undefined");

  await banner.getByRole("button", { name: "Accept" }).click();
  await expect(banner).toBeHidden();
  await expect
    .poll(() =>
      hits.some((url) => url.includes("googletagmanager.com/gtag/js")),
    )
    .toBe(true);
  await expect
    .poll(() => hits.some((url) => url.includes("connect.facebook.net")))
    .toBe(true);
  expect(await page.evaluate(() => typeof window.gtag)).toBe("function");
  expect(await page.evaluate(() => typeof window.fbq)).toBe("function");

  // The choice is remembered: no banner on the next visit.
  await page.reload();
  await expect(banner).toBeHidden();
});

test("declining keeps every tracker off", async ({ page }) => {
  const hits: string[] = [];
  await page.route(TRACKERS, (route) => {
    hits.push(route.request().url());
    return route.fulfill({ status: 204, body: "" });
  });
  await page.goto("/");
  await page
    .getByRole("region", { name: "Cookie choice" })
    .getByRole("button", { name: "Decline" })
    .click();
  await page.reload();
  await page.waitForTimeout(1500);
  expect(hits).toEqual([]);
  await expect(
    page.getByRole("button", { name: "Cookie settings" }),
  ).toBeVisible();
});
