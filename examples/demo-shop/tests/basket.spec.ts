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
