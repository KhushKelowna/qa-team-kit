# Priority rules

Priority says **when** a case must run and how bad it is to skip it. Decide it from the impact on
the people using the product, not from how hard the case is to write. When the project has a
`QA-PROFILE.md`, its examples per priority come first.

| Priority | Meaning | Typical cases |
| --- | --- | --- |
| `P1` | Must pass before any release. A failure blocks the release. | Sign-in, tokens and permissions, data being saved or rejected correctly, calculations shown as truth, data being replaced instead of duplicated |
| `P2` | Should pass before a release. A failure needs a decision. | Filters, sorting, secondary details, error messages, empty states, refresh |
| `P3` | Nice to check. A failure can ship with a known-issue note. | Wording, layout details, rare edge cases with a workaround |

## Rules

- Priority and risk are decided separately, then checked against each other: a `high` risk case
  is never `P3`. The validator enforces this.
- If a case protects against wrong data being shown as truth (a wrong total, a lost record), it
  is `P1` even when the screen it appears on is minor.
- Do not mark everything `P1`. Aim for roughly a quarter of cases at `P1` in each area. If more
  than half are `P1`, look again.
