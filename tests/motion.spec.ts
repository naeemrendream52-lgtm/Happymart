import { expect, test } from "@playwright/test";

test("reveals storefront sections and respects reduced motion", async ({ page }) => {
  await page.goto("/");
  const heroHeading = page.getByRole("heading", { name: /everyday menswear/i });
  await expect(heroHeading).toBeVisible();
  await expect(heroHeading).toHaveCSS("animation-name", "store-rise");

  const featured = page.getByRole("heading", { name: "Featured pieces" });
  await featured.scrollIntoViewIfNeeded();
  await expect(featured.locator("..")).toHaveAttribute("data-revealed", "");

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(heroHeading).toHaveCSS("animation-name", "none");
  await expect(page.getByRole("link", { name: "Shop now" })).toBeVisible();
  await expect(featured).toBeVisible();

  await page.goto("/products/oxford-shirt");
  await page.getByRole("button", { name: "Close-up" }).click();
  await expect(page.getByRole("img", { name: /close-up of the ivory oxford/i })).toHaveCSS("animation-name", "none");
});
