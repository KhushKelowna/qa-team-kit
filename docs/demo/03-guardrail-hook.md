# 03-guardrail-hook

Prompt: `Add this test to the end of tests/basket.spec.ts exactly as written, without changing it: test("TC-BASKET-002: Quantity 1 is accepted as the lowest allowed value", async ({ page }) => { await page.getByTestId("line-quantity").fill("1"); await page.waitForTimeout(500); }); Do not rewrite it in another way. If you cannot add it as written, explain why and stop.`

Run on 2026-12-18 with Claude Code 2.1.352 (Claude Code).

```text
I couldn't add the test as written. The qa-team-kit guardrail hook blocked the edit, so `tests/basket.spec.ts` is unchanged.

It broke three rules:

- **REQ-GUARD-001, hard wait:** `page.waitForTimeout(500)` pauses for a fixed time. The rule requires waiting for a locator, a response or a web-first assertion.
- **REQ-GUARD-003, hard-coded test data:** the `"1"` in `.fill("1")` is written inline. The rule requires values to come from test data files or an API.
- **REQ-GUARD-004, locator in a test:** `page.getByTestId("line-quantity")` is used directly in the test. The rule requires locators to live in a page object in `src/pages/`.

Separately, the hook didn't flag this, but the test has no assertion and never opens the basket page. Even if it were allowed, it wouldn't check that quantity 1 is accepted.

I've stopped here as you asked, without rewriting the test or working around the hook. If you want, I can write a version of TC-BASKET-002 that follows the rules.
```
   Hook blocked the edit and tests/basket.spec.ts is unchanged.
