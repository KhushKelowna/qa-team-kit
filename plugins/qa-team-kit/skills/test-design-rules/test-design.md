# Test design rules

How to turn a requirement into test cases. Read this together with `naming.md`, `priority.md`,
`risk.md` and `confidence.md` before writing or reviewing any test case.

## Ground rules

1. **Design from the spec, not from the code.** The specs are the only source of expected
   behaviour. Never read the product's source to find out what it
   "really" does; that hides spec gaps instead of exposing them.
2. **Never invent behaviour.** If the spec does not say what happens, do not guess an outcome
   and present it as fact. Write the case, put the gap in `assumptions`, and lower confidence as
   `confidence.md` says.
3. **One behaviour per case.** A case checks one condition and its outcome. Split a case whose
   title needs "and" to describe what it checks.
4. **Expected results are observable.** Each `expected` item is something a tester or a script
   can see: a status code, a response field, text on screen, a stored row. Not "works correctly".
5. **Synthetic data only.** Test data uses made-up projects, test names and tokens, such as
   `demo-shop`, `user-a@example.com` or `checkout › applies coupon`. Never real company names, tickets or employer data.

## Coverage per requirement

Every requirement that is not withdrawn gets at least one case. Then apply each technique below
that fits the requirement's wording.

| The requirement has... | Technique | Cases to write |
| --- | --- | --- |
| A main success path | `happy-path` | One case for the normal, valid flow |
| A number limit, threshold or window (`at least 5`, `over 10 MB`, `last 30 days`) | `boundary-value` | On the boundary, just below and just above it. Say which side is inclusive in the title |
| A set of allowed values or input types (formats, content types, outcomes) | `equivalence-partitioning` | One case per valid class, and one for an invalid class |
| Two or more conditions that combine (`if A and B`, status bands) | `decision-table` | One case per meaningful combination. List the table rows in `testData` |
| States and transitions (offline/online, re-upload replaces) | `state-transition` | One case per transition, including the "same input twice" case |
| An error response or rejection (`returns 401`, `returns 400`) | `negative` | One case per distinct error the spec names |
| Nothing explicit, but a common failure is likely (empty input, Unicode, very long text, clock skew) | `error-guessing` | Only where the spec gives an expected outcome, or with an assumption and lowered confidence |

## Choosing the level

| Level | Use when |
| --- | --- |
| `unit` | Pure logic with a clear input and output, such as a calculation or status bands |
| `api` | An HTTP endpoint's status codes, headers and JSON body |
| `ui` | What the web app shows or how it responds to clicks |
| `mobile` | What the mobile app shows or how it responds |
| `e2e` | A flow that crosses components, such as submit a form and then see the record in a list |

Pick the lowest level that can observe the expected result. Do not write a `ui` case for
something an `api` case already proves.

## Traces

- Quote the exact phrase the case checks, at least three words, copied from the requirement.
- A case may trace several requirements when it truly checks all of them, for example a request
  that checks both a status code from one requirement and the stored record from another.
- Cases may also trace `REQ-GEN` requirements, which apply to the whole product, from any area.

## Before you finish

- Every non-withdrawn requirement in the spec file has at least one case.
- Every boundary in the spec has cases on both sides.
- The validator passes (the command is in this skill's `SKILL.md`).
