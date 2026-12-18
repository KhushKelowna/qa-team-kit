# 04-automate-case

Prompt: `/qa-team-kit:automate-case TC-BASKET-005. Demo Shop has no running app, so write the test and run the checks, but do not try to run the test itself.`

Run on 2026-12-18 with Claude Code 2.1.352 (Claude Code).

```text
I've written the test for TC-BASKET-005, and the guardrails pass. The lint, type check, unit tests and `npm run examples` didn't run, because those commands need approval this session can't give. As you asked, I didn't run the test itself.

**File changed:** `tests/basket.spec.ts`, with one new test tagged `@P1`. It needed no new locators because it only makes API calls.

**What it does**
- **Setup:** it puts one `mug` line with quantity 1 in the basket and checks that this was accepted. The product comes from `src/data/products.ts`.
- **Check:** it sets the quantity to 11, then expects a 4xx response containing "Choose a quantity from 1 to 10".

**Adaptations (the first two are in a comment above the test)**
- **Endpoint:** the spec doesn't name one for changing a line's quantity. I send the line again to `/api/basket`, which the existing tests already use. If the real app has a separate update endpoint, change that call.
- **Message "shown":** for an API test, I took this to mean the message is in the response body.
- **Rejection status:** the spec gives no status code, so the test accepts any 4xx.

The test doesn't check that the line keeps its previous quantity, because neither this case nor the spec says it should. TC-BASKET-003 does expect that, but lists it as an assumption.

**Still to run, from the repo root:**

```bash
npm run lint && npm run typecheck && npm test && npm run examples
```

The type check won't cover this test, because `tsconfig.json` doesn't include `examples/`.

**Skill problem:** the first lookup failed because the skill read the ID as `TC-BASKET-005.`, including the full stop from your sentence. I reran it with `TC-BASKET-005`. Anyone who types a sentence after the ID could hit the same error, so it may be worth having the skill strip trailing punctuation.

Nothing is committed.
```
