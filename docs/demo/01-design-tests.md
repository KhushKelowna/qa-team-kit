# 01-design-tests

Prompt: `/qa-team-kit:design-tests 02-coupons.md`

Run on 2026-12-18 with Claude Code 2.1.352 (Claude Code).

```text
I designed 25 coupon test cases, and 6 of them are flagged for human review. The validator passes with no problems. None of the cases have been run against the product.

**File:** `test-cases/coupon.yaml`

## Flagged cases

| ID | Title | Confidence | Main reason |
| --- | --- | --- | --- |
| TC-COUPON-005 | SAVE10 on a 20.05 total rounds the half cent in 18.045 up to 18.05 | 60 | Rounding method isn't stated, so 18.04 is also possible |
| TC-COUPON-010 | Applied SAVE10 stops applying when the basket drops from 25.00 to 12.50 | 60 | Spec doesn't say the minimum is checked again after the coupon is applied |
| TC-COUPON-015 | Lower-case `save10` is treated as an unknown code | 65 | Case sensitivity isn't stated |
| TC-COUPON-016 | Submitting an empty coupon code shows the not-valid message | 65 | Empty input isn't covered |
| TC-COUPON-017 | Second valid coupon replaces SAVE10 instead of adding to it | 60 | Only SAVE10 is defined, so the case uses an invented `TEST20` code and can't run yet |
| TC-COUPON-024 | Discounted total of 49.995 is rounded to 50.00 first, so delivery is free | 60 | Rounding and its order decide between a 0.00 and a 4.99 fee |

## Questions for the product owner

1. **Rounding (REQ-COUPON-002):** Is the discount rounded, or the discounted total? Does a half cent round up?
2. **Free delivery (REQ-COUPON-006):** Is it decided on the rounded total? A 55.55 basket becomes 49.995, so the answer changes the fee.
3. **Falling below 20.00 (REQ-COUPON-003):** Is an applied coupon removed, and does it come back if the basket grows again? When does the message appear?
4. **Basket changes (REQ-COUPON-002):** Is the discount recalculated after the basket changes? TC-COUPON-011 assumes yes.
5. **Other coupons (REQ-COUPON-005):** Which valid codes exist besides SAVE10, and how are they calculated?
6. **Same code twice (REQ-COUPON-005):** Does this count as a replacement? TC-COUPON-018 assumes yes, with one discount.
7. **Failed second code (REQ-COUPON-004, 005):** Does SAVE10 stay if the next code is unknown? TC-COUPON-019 assumes yes. What if the next code is valid but the basket is too small for it? No case covers that.
8. **Unknown code in a basket under 20.00 (REQ-COUPON-003, 004):** Which message appears? TC-COUPON-014 assumes only the not-valid one.
9. **Code entry (REQ-COUPON-004):** Are codes case-sensitive, are surrounding spaces ignored, and what does an empty field do?
10. **Display, removal and guests (REQ-COUPON-001):** How is an applied coupon shown, can it be removed, and can guests use one? Removal and guest use have no cases.

## Before you use these

- **Review:** every case is `draft` or `flagged` until a human reviews it. You can run `/qa-team-kit:review-tests` to challenge them first.
- **Priorities:** 10 of the 25 cases are P1, above the guideline of about a quarter. The designer's reason is that `QA-PROFILE.md` puts basket totals and delivery fees at P1.
- **Test data:** the current demo products can't add up to totals such as 19.99 or 55.55. Those rounding and boundary cases are written at `unit` level, and running them through the UI would need extra test products.
```
