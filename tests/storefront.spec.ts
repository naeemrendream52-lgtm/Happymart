import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";

test("browse, select a variant, refresh the cart, and place a demo order", async ({ page }) => {
  await page.goto("/");
  const hero = page.getByRole("img", { name: /charcoal overshirt/i });
  await expect(hero).toBeVisible();
  await expect.poll(() => hero.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("link", { name: "Shop now" }).click();
  await expect(page.getByRole("heading", { name: "Shop all" })).toBeVisible();
  await page.getByLabel("Search products").fill("oxford");
  await page.getByLabel("Category").selectOption("shirts");
  await page.getByLabel("Min (USD)").fill("40");
  await page.getByLabel("Max (USD)").fill("45");
  await page.getByLabel("Sort by").selectOption("price-desc");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/q=oxford&category=shirts&min=40&max=45&sort=price-desc/);
  await page.reload();
  await expect(page.getByLabel("Search products")).toHaveValue("oxford");
  await expect(page.getByText("1 product", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /classic oxford shirt/i }).click();

  await page.getByRole("button", { name: "Close-up" }).click();
  await expect(page.getByRole("img", { name: /close-up of the ivory oxford/i })).toBeVisible();
  await page.getByRole("radio", { name: /^Large\b/i }).check();
  await expect(page.getByText("Out of stock", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add to Cart" })).toBeDisabled();
  await page.getByRole("radio", { name: /medium/i }).check();
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await page.getByRole("link", { name: "View cart" }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await page.reload();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();

  await page.getByRole("button", { name: "Increase quantity of Classic Oxford Shirt" }).click();
  await expect(page.getByRole("link", { name: "Cart, 2 items" })).toBeVisible();
  await page.getByRole("button", { name: "Decrease quantity of Classic Oxford Shirt" }).click();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();
  await page.getByRole("link", { name: "Checkout", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Demo checkout" })).toBeVisible();
  await expect(page.getByText("$42.00").last()).toBeVisible();
  await expect(page.getByRole("main").locator("form input")).toHaveCount(0);
  await page.getByRole("button", { name: "Place demo order" }).click();
  await expect(page.getByRole("heading", { name: "Demo order placed" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: /Classic Oxford Shirt.*Qty 1/ })).toBeVisible();
  await expect(page.getByText("$42.00").last()).toBeVisible();
  await expect(page.getByRole("link", { name: "Cart, 0 items" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Demo order placed" })).toBeVisible();
});

test("filters report empty results and a line can be removed", async ({ page }) => {
  await page.goto("/shop?q=unmatched");
  await expect(page.getByRole("heading", { name: "No products found" })).toBeVisible();
  await page.getByRole("link", { name: "Clear filters" }).click();
  await expect(page.getByText("12 products", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /everyday piqu/i }).click();
  await page.getByRole("button", { name: "Add to Cart" }).click();
  await page.getByRole("link", { name: "View cart" }).click();
  await page.getByRole("button", { name: /remove everyday piqu/i }).click();
  await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
});

test("server rejects unavailable stock and ignores browser-provided pricing", async ({ page, baseURL }) => {
  const headers = { Origin: baseURL! };
  const unavailable = await page.request.post("/api/checkout", {
    headers, data: { id: randomUUID(), lines: [{ productId: "oxford-shirt", variantId: "large", quantity: 1 }] },
  });
  expect(unavailable.status()).toBe(400);
  const checkout = await page.request.post("/api/checkout", {
    headers, data: { id: randomUUID(), lines: [{ productId: "oxford-shirt", variantId: "small", quantity: 2, price: 1 }], total: 1 },
  });
  expect(checkout.ok()).toBeTruthy();
  await page.goto((await checkout.json()).url);
  await expect(page.getByText("$84.00").last()).toBeVisible();
  await page.goto("/order-confirmation?session_id=cs_test_not_our_session");
  await expect(page.getByRole("heading", { name: "Order not found" })).toBeVisible();
});

