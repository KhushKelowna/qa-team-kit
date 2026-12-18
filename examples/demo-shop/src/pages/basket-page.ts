import type { Locator, Page } from "@playwright/test";

/** Page object for the Demo Shop basket. Locators live here, never in tests (REQ-GUARD-004). */
export class BasketPage {
  readonly lines: Locator;
  readonly total: Locator;
  readonly deliveryFee: Locator;

  constructor(private readonly page: Page) {
    this.lines = page.getByTestId("basket-line");
    this.total = page.getByTestId("basket-total");
    this.deliveryFee = page.getByTestId("delivery-fee");
  }

  async open(): Promise<void> {
    await this.page.goto("/basket");
  }

  quantityOf(product: string): Locator {
    return this.lines.filter({ hasText: product }).getByTestId("line-quantity");
  }
}
