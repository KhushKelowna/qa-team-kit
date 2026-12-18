# QA profile

<!-- Copy this file to your specs folder as QA-PROFILE.md and fill it in. The test-designer and
test-reviewer agents read it together with the plugin's priority and risk rules. Keep it short:
it is about what matters most in this product, not a test plan. -->

## Product

One or two sentences: what the product does and who uses it.

## Priority examples

| Priority | Typical cases in this product |
| --- | --- |
| `P1` | The flows that block a release when broken, e.g. checkout totals, sign-in |
| `P2` | The flows that need a decision when broken, e.g. search filters |
| `P3` | Cosmetic or rare, e.g. footer links |

## Risk hot spots

Requirements or areas that start at `high` risk unless a case only touches display. Name the
requirement IDs where you can.

- `REQ-…`: why it is risky (complex logic, money, parsing, permissions, time zones).

## Test data

Synthetic names and values the team uses, so cases stay consistent, e.g. a shop called `demo-shop`
and users `user-a@example.com` and `user-b@example.com`.
