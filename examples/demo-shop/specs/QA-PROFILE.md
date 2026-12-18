# QA profile

## Product

Demo Shop is a made-up web shop. Shoppers add products to a basket and pay.

## Priority examples

| Priority | Typical cases in this product |
| --- | --- |
| `P1` | Basket totals and delivery fees, quantity limits |
| `P2` | Messages shown when input is rejected |
| `P3` | Wording and layout |

## Risk hot spots

- `REQ-BASKET-004`, `REQ-BASKET-005`: money shown as truth.
- `REQ-BASKET-003`: doing the same thing twice.

## Test data

Products `mug` (12.50), `poster` (25.00), `frame` (49.99) and `lamp` (50.01). User
`user-a@example.com`.
