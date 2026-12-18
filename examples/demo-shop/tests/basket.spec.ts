import { expect, test } from "@playwright/test";
import { products } from "../src/data/products.ts";
import { BasketPage } from "../src/pages/basket-page.ts";

// Illustration only: Demo Shop is not a real app, so these tests are never run. The guardrails
// check them in CI (npm run examples).

test("TC-BASKET-008: Basket total is the sum of price times quantity, with two decimals", { tag: ["@P1"] }, async ({ page, request }) => {
  await request.post("/api/basket", { data: { lines: [{ product: products.mug.slug, quantity: 2 }, { product: products.poster.slug, quantity: 1 }] } });
  const basket = new BasketPage(page);
  await basket.open();
  await expect(basket.total).toHaveText("50.00");
});

test("TC-BASKET-006: Adding the same product twice gives one line with quantity 2", { tag: ["@P1"] }, async ({ page, request }) => {
  for (let i = 0; i < 2; i += 1) {
    await request.post("/api/basket/add", { data: { product: products.mug.slug } });
  }
  const basket = new BasketPage(page);
  await basket.open();
  await expect(basket.lines).toHaveCount(1);
  await expect(basket.quantityOf(products.mug.slug)).toHaveText("2");
});

// Adapted: the spec names no endpoint for changing a line's quantity, so this sends the line again
// with the new quantity to /api/basket. At API level, "shown" means the message is in the response.
test("TC-BASKET-005: Quantity 11 is rejected with the quantity message", { tag: ["@P1"] }, async ({ request }) => {
  const setQuantity = (quantity: number) =>
    request.post("/api/basket", { data: { lines: [{ product: products.mug.slug, quantity }] } });

  const setup = await setQuantity(1);
  expect(setup.ok()).toBe(true);

  const response = await setQuantity(11);
  expect(response.status()).toBeGreaterThanOrEqual(400);
  expect(response.status()).toBeLessThan(500);
  expect(await response.text()).toContain("Choose a quantity from 1 to 10");
});
