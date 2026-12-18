# Severity and priority

**Severity** is how bad the defect is for the people using the product. **Priority** is how soon
it must be fixed. Decide them separately.

| Severity | When |
| --- | --- |
| `critical` | Data is lost or corrupted, wrong data is shown as true (a wrong total, score or status), a security or permission hole, or a main flow is blocked with no workaround |
| `major` | A feature does not work as the requirement says, and the workaround is hard or unknown |
| `minor` | A feature works with a reasonable workaround, or a secondary detail is wrong |
| `trivial` | Wording, layout or cosmetic only |

## Rules

- A defect found by a test case with `risk: high` is at least `major`.
- Priority starts from the test case's priority (`P1`, `P2`, `P3`) and the team's release rules.
  A `critical` defect is `P1`.
- An intermittent failure keeps the severity of the failure itself. Say how often it happened.
- A behaviour no requirement covers is a spec gap: report it, and say severity is to be decided
  with the product owner.
