# Coupons

This spec has no test cases yet. The demo (`scripts/demo.sh`) designs and reviews them.

## Applying a coupon

- **REQ-COUPON-001:** A shopper can enter one coupon code in the basket.
- **REQ-COUPON-002:** The code `SAVE10` takes 10% off the basket total, rounded to two decimals.
- **REQ-COUPON-003:** A coupon only applies to baskets of 20.00 or more before the discount. A
  smaller basket shows the message "Add more items to use this coupon".
- **REQ-COUPON-004:** An unknown code shows the message "This coupon is not valid" and the total does
  not change.
- **REQ-COUPON-005:** Entering a second coupon replaces the first.

## Delivery

- **REQ-COUPON-006:** Free delivery is decided on the basket total after the coupon.
