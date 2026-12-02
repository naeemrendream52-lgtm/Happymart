import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { testPassword } from "../playwright.admin.config";

test("protects the portal and saves, publishes, and unpublishes a real listing", async ({ page, browser, baseURL }) => {
  await page.goto("/admin/products/new");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("Admin password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("didn’t match");

  await page.getByLabel("Admin password").fill(testPassword);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("heading", { name: "Product listings" })).toBeVisible();
  await page.getByRole("link", { name: "Add product" }).click();
  await page.getByLabel("Product name").fill("Test Porch Planter");
  await page.getByLabel("Category").selectOption("planters");
  await page.getByLabel("Description", { exact: true }).fill("A planter listed by the admin portal test.");
  await page.getByLabel("Main photo", { exact: true }).setInputFiles("public/images/terracotta.webp");
  await page.getByLabel("Main photo description").fill("Orange clay planter");
  await page.getByLabel("Price (USD)").fill("25");
  await page.getByLabel("Stock", { exact: true }).fill("5");
  await page.getByRole("button", { name: "Add variant" }).click();
  await page.getByLabel("Variant selector label").fill("Size");
  const secondVariant = page.getByRole("group", { name: "Variant 2" });
  await secondVariant.getByLabel("Variant name").fill("Large");
  await secondVariant.getByLabel("Price (USD)").fill("39.50");
  await secondVariant.getByLabel("Stock").fill("2");
  await page.getByRole("button", { name: "Save product" }).click();

  await expect(page.getByRole("status")).toContainText("Product saved");
  const listing = page.getByRole("row").filter({ hasText: "Test Porch Planter" });
  await expect(listing).toContainText("Draft");
  const editor = listing.getByRole("link", { name: "Edit Test Porch Planter" });
  const productId = (await editor.getAttribute("href"))!.split("/").at(-1)!;
  const productPath = "/products/" + productId;

  const shopper = await browser.newPage({ baseURL });
  try {
    await shopper.goto("/shop?q=Test+Porch+Planter");
    await expect(shopper.getByText("0 products", { exact: true })).toBeVisible();
    await shopper.goto(productPath);
    await expect(shopper.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await editor.click();
    const draftImage = page.getByRole("img", { name: "Orange clay planter" });
    await expect.poll(() => draftImage.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    const imagePath = await draftImage.getAttribute("src");
    expect((await shopper.request.get(imagePath!)).status()).toBe(404);
    await page.getByLabel("Publication status").selectOption("published");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(listing).toContainText("Published");

    await shopper.goto("/shop?q=Test+Porch+Planter");
    await shopper.getByRole("link", { name: /test porch planter/i }).click();
    await expect(shopper.getByRole("heading", { name: "Test Porch Planter" })).toBeVisible();
    const productPhoto = shopper.getByRole("img", { name: "Orange clay planter" });
    await expect.poll(() => productPhoto.evaluate((element: HTMLImageElement) => element.naturalWidth)).toBeGreaterThan(0);
    await shopper.getByRole("radio", { name: "Large" }).check();
    await shopper.getByRole("button", { name: "Add to Cart" }).click();
    await shopper.getByRole("link", { name: "View cart" }).click();
    await expect(shopper.getByText("$39.50", { exact: true }).last()).toBeVisible();
    const cart = await shopper.evaluate(() => JSON.parse(localStorage.getItem("happy-mart.cart.v1")!));

    await editor.click();
    await page.getByRole("group", { name: "Variant 2" }).getByLabel("Price (USD)").fill("45.50");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(page.getByRole("heading", { name: "Product listings" })).toBeVisible();
    await shopper.reload();
    await expect(shopper.getByText("$45.50", { exact: true }).last()).toBeVisible();
    const checkout = await shopper.request.post("/api/checkout", {
      headers: { Origin: baseURL! }, data: { id: randomUUID(), lines: cart },
    });
    expect(checkout.ok()).toBeTruthy();
    await shopper.goto((await checkout.json()).url);
    await expect(shopper.getByText("$45.50", { exact: true }).last()).toBeVisible();

    await editor.click();
    await page.getByLabel("Publication status").selectOption("draft");
    await page.getByRole("button", { name: "Save product" }).click();
    await expect(listing).toContainText("Draft");
    await shopper.goto("/cart");
    await expect(shopper.getByRole("heading", { name: "Unavailable item" })).toBeVisible();
    await shopper.getByRole("button", { name: "Remove unavailable item" }).click();
    await expect(shopper.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  } finally {
    await shopper.close();
  }

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
});
