# Risk rules

Risk says **how likely and how harmful** a failure in this behaviour is. It decides where the
deepest testing goes. Rate it as impact × likelihood.

## Impact

- **High:** wrong data is shown as true (a wrong total, score or status), data is lost or
  duplicated, or someone without permission can read or write data.
- **Medium:** a feature does not work but the data is still correct, or there is a workaround.
- **Low:** cosmetic, or wording only.

## Likelihood

- **High:** complex logic (calculations, weighting, parsing several input formats), boundaries,
  time and time zones, or behaviour added through a late clarification of the spec.
- **Medium:** ordinary branching logic and input validation.
- **Low:** static content and simple display.

## Risk level

| Impact \ Likelihood | High | Medium | Low |
| --- | --- | --- | --- |
| **High** | `high` | `high` | `medium` |
| **Medium** | `high` | `medium` | `low` |
| **Low** | `medium` | `low` | `low` |

## Hot spots

The project's `QA-PROFILE.md` lists the requirements of this product that start at `high` unless a
case clearly only touches display. Without a profile, these usually are:

- Calculations whose result is shown as truth (scores, totals, prices, statuses).
- Parsing external input, such as uploaded files or third-party payloads.
- Authentication, tokens and permissions.
- Doing the same thing twice (re-submit, re-upload, retry).
