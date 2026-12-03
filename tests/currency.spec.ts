import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("detects PKR, shares that price range, and keeps the receipt currency after an override", async ({ page, baseURL }) => {
  await page.setExtraHTTPHeaders({ "x-vercel-ip-country": "PK" });
  await page.goto("/shop");
  await expect(page.getByLabel("Currency settings, currently PKR")).toBeVisible();
  await page.getByLabel("Search products").fill("oxford");
  await page.getByLabel("Min (PKR)").fill("11700");
  await page.getByLabel("Max (PKR)").fill("11800");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/priceCurrency=PKR/);
  const shareUrl = page.url();
  await expect(page.getByText("1 product", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /classic oxford shirt/i }).click();
  await expect(page.getByText(/PKR\s*11,770\.50/)).toBeVisible();
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page.getByRole("heading", { name: "Your cart" })).toBeVisible();
  await expect(page.getByRole("complementary").getByText(/PKR\s*11,770\.50/)).toBeVisible();

  await page.getByRole("link", { name: "Checkout", exact: true }).click();
  await expect(page.getByText("Demo total (PKR)", { exact: true })).toBeVisible();
  const changed = await page.request.post("/api/checkout", {
    headers: { Origin: baseURL!, "x-vercel-ip-country": "PK" },
    data: {
      id: randomUUID(),
      lines: [{ productId: "oxford-shirt", variantId: "small", quantity: 1 }],
      quote: { currency: "PKR", subtotal: 1 },
    },
  });
  expect(changed.status()).toBe(409);

  await page.getByRole("button", { name: "Place demo order" }).click();
  await expect(page.getByRole("heading", { name: "Demo order placed" })).toBeVisible();
  await expect(page.getByText(/PKR\s*11,770\.50/).last()).toBeVisible();
  await page.getByLabel("Currency settings, currently PKR").click();
  await page.getByLabel("Shopping currency").selectOption("CAD");
  await page.getByRole("button", { name: "Apply currency" }).click();
  await expect(page.getByLabel("Currency settings, currently CAD")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Currency settings, currently CAD")).toBeVisible();
  await expect(page.getByText("Demo total (PKR)")).toBeVisible();
  await expect(page.getByText(/PKR\s*11,770\.50/).last()).toBeVisible();

  await page.goto(shareUrl);
  await expect(page.getByLabel("Min (PKR)")).toHaveValue("11700");
  await expect(page.getByText("1 product", { exact: true })).toBeVisible();
  await expect(page.getByText("CA$52.50", { exact: false })).toBeVisible();
  await page.getByLabel("Currency settings, currently CAD").click();
  await page.getByLabel("Shopping currency").selectOption("auto");
  await page.getByRole("button", { name: "Apply currency" }).click();
  await expect(page.getByLabel("Currency settings, currently PKR")).toBeVisible();
});

test("a Japan country header uses zero-decimal prices", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.setExtraHTTPHeaders({ "cf-ipcountry": "JP" });
  await page.goto("/products/oxford-shirt");
  await expect(page.getByLabel("Currency settings, currently JPY")).toBeVisible();
  await expect(page.getByText("¥6,300", { exact: true })).toBeVisible();
  await page.getByLabel("Currency settings, currently JPY").click();
  const menu = page.locator(".currency-form");
  await expect(menu).toBeVisible();
  const bounds = await menu.boundingBox();
  expect(bounds?.x).toBeGreaterThanOrEqual(0);
  expect(bounds && bounds.x + bounds.width).toBeLessThanOrEqual(320);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
