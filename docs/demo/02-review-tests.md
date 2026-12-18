# 02-review-tests

Prompt: `/qa-team-kit:review-tests COUPON`

Run on 2026-12-18 with Claude Code 2.1.352 (Claude Code).

```text
The COUPON review is done. The `test-reviewer` agent fixed what the spec settles in `test-cases/coupon.yaml` and flagged the rest. I ran the validator afterwards and it reports no problems.

## Counts

| | Before | After |
| --- | --- | --- |
| Cases | 25 | 27 |
| Flagged | 6 | 8 |
| P1 | 10 | 12 |

## Findings

| Case | Problem | Result |
| --- | --- | --- |
| 006, 008, 018, 020–023 | Expected values rely on the 10% discount and rounding in REQ-COUPON-002, which wasn't traced | Trace added |
| 009 | Tested the "below minimum" message at 12.50, far from the 20.00 boundary | Now tests 19.99 |
| 026 (new) | Nothing checked that the message is absent at exactly 20.00 | Added |
| 010 | Checked the total and the message in one case | Now checks only the total; score 60 → 75, P2 → P1, still flagged |
| 027 (new) | Message half of 010 | Added and flagged, score 60 |
| 011 | Over-confident about what happens when the basket changes after a coupon is applied | Score 85 → 75 |
| 014 | The spec doesn't say which message wins, but the case wasn't flagged | Flagged; P3 → P2, risk low → medium |
| 015, 016 | Priority too low for rejected-input messages under the QA profile | P3 → P2 |
| 019 | Protects the basket total but wasn't P1 | P2 → P1 |
| 024 | Blamed half-cent rounding, but what matters is whether the discount or the total is rounded | Assumption, rationale and question corrected |
| 025 | Quoted "stable" but only checked that the attribute exists | Now compares the value across a reload; score 90 → 80 |

## Before and after: TC-COUPON-009

The old case would still pass if the message only appeared below 15.00, for example.

```yaml
# before
title: SAVE10 on a basket below 20.00 shows the add-more-items message
technique: negative
preconditions:
  - The basket has 1 × `testData.product`, total 12.50
testData:
  product: mug (12.50)

# after
title: SAVE10 on a basket of 19.99 shows the add-more-items message
technique: boundary-value
preconditions:
  - The basket has 1 × `testData.product`, total 19.99
testData:
  product: test product (19.99)
```

## Flagged cases: questions for you

| Case | Question |
| --- | --- |
| 005 | Is the discount or the discounted total rounded, and does a half cent round up? |
| 010 | What happens to an applied coupon when the basket falls below 20.00? Is it removed, or kept and reapplied if the basket grows again? |
| 014 | Which message is shown for an unknown code in a basket below 20.00: not-valid, add-more-items, or both? |
| 015 | Are codes case-sensitive, and are spaces around a code ignored? |
| 016 | What happens when an empty coupon field is submitted? |
| 017 | Which valid coupons exist besides SAVE10? This case can't run without a second one. |
| 024 | Is free delivery decided on the rounded total or on 49.995? The answer to 005 also affects this. |
| 027 | Does the add-more-items message appear when an applied coupon stops applying, without re-entering the code? |

## Still open

- **Replacement rule:** until 017 is answered, no runnable case replaces one valid coupon with a different one.
- **P1 share:** it is now 44%, against a guideline of about a quarter. The profile puts basket totals at P1, but the agent left 003, 004, 005, 008, 023 and 024 at P2 to limit the share. Please confirm that trade-off.
- **Test data:** 009 and 026 need products priced 19.99 and 20.00, which the QA profile doesn't list.
- **Spaces around a code:** 015 asks about them, but no case tests them yet.

Would you like me to save this report as a Markdown file next to the test cases, for example `test-cases/coupon-review.md`?
```
