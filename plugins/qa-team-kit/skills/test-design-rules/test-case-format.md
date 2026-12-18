# Test case format

Test cases are YAML, one file per spec area, in the project's test cases folder. YAML keeps them
readable in a pull request diff, which is where a human reviews them.

```yaml
area: LOGIN
spec: 01-login.md
cases:
  - id: TC-LOGIN-001
    title: Sign-in with a wrong password returns 401
    traces:
      - requirement: REQ-LOGIN-002
        quote: A wrong password returns HTTP 401
    technique: negative
    level: api
    priority: P1
    risk: high
    preconditions:
      - The user in `testData.user` exists
    steps:
      - Send POST /api/login with `testData.user` and the password `testData.wrongPassword`
    expected:
      - The response status is 401
      - No session cookie is set
    testData:
      user: user-a@example.com
      wrongPassword: not-the-password
    confidence:
      score: 90
      rationale: -10 the spec does not say whether a session cookie is cleared.
    review:
      status: draft
```

## Fields

| Field | Required | Values |
| --- | --- | --- |
| `area` | yes | Upper-case area from the requirement IDs, e.g. `LOGIN` |
| `spec` | yes | Spec file name in the specs folder, e.g. `01-login.md` |
| `cases[].id` | yes | `TC-<AREA>-<NNN>`, unique across all files |
| `cases[].title` | yes | What is checked and the expected outcome, in one line |
| `cases[].traces` | yes, 1+ | `requirement` ID and a verbatim `quote` of at least three words from it |
| `cases[].technique` | yes | `happy-path`, `equivalence-partitioning`, `boundary-value`, `decision-table`, `state-transition`, `negative`, `error-guessing` |
| `cases[].level` | yes | `unit`, `api`, `ui`, `mobile`, `e2e` |
| `cases[].priority` | yes | `P1` (must pass to release), `P2`, `P3` |
| `cases[].risk` | yes | `high`, `medium`, `low` |
| `cases[].preconditions` | no | List of states that must hold before the steps |
| `cases[].steps` | yes, 1+ | Actions, one per item |
| `cases[].expected` | yes, 1+ | Observable results, one per item |
| `cases[].testData` | no | Map of named values used in the steps |
| `cases[].assumptions` | no | Where the spec was unclear and the designer had to assume |
| `cases[].confidence` | yes | `score` 0 to 100 and a `rationale` |
| `cases[].review` | no | `status` (`draft`, `approved`, `flagged`, `rejected`) and `notes`. Defaults to `draft` |

A quote matches when it appears in the requirement's text, ignoring Markdown emphasis, code marks,
case and runs of whitespace. A case can only trace requirements from its own file's area, or
`REQ-GEN` requirements, which apply to the whole product. Tracing a withdrawn requirement (one
whose text starts with `**Withdrawn**`) is an error.
