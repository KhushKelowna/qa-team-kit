# Basket

## Adding items

- **REQ-BASKET-001:** A signed-in user can add a product to the basket from the product page.
- **REQ-BASKET-002:** The quantity of one line must be between 1 and 10. A quantity outside that
  range is rejected with the message "Choose a quantity from 1 to 10".
- **REQ-BASKET-003:** Adding a product that is already in the basket increases the quantity of the
  existing line instead of adding a second line.

## Totals

- **REQ-BASKET-004:** The basket total is the sum of price × quantity for every line, shown with
  two decimals.
- **REQ-BASKET-005:** Orders of 50.00 or more get free delivery. Smaller orders pay a delivery fee
  of 4.99.
- **REQ-BASKET-006:** **Withdrawn** Gift wrapping is no longer offered.
