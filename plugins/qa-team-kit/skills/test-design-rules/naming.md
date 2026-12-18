# Naming rules

## Case IDs

- `TC-<AREA>-<NNN>`, where `<AREA>` matches the file's `area` and the requirement IDs, for
  example `TC-LOGIN-014`.
- Number cases in the order they are written, starting at `001`. Never reuse or renumber an ID,
  even after a case is deleted, because reviews, bugs and automation refer to it.

## Titles

A title says **what** is done, under **which condition**, and **what happens**, in one line of
at most 100 characters, in plain present tense.

| Good | Why |
| --- | --- |
| `Sign-in with a wrong password returns 401` | Action, condition and outcome |
| `Basket total is 0 when every item is removed` | Names the exact condition |
| `Upload of exactly 10 MB is accepted` | States which side of the boundary |

| Avoid | Why |
| --- | --- |
| `Verify that sign-in works` | Starts with filler, and has no condition or outcome |
| `Test 401` | Not readable without the steps |
| `Sign-in should be rejected if password is wrong` | "should" hides whether this is required |

Titles must not start with `Verify`, `Check`, `Ensure`, `Validate` or `Test that`, and must not
contain `should`. "Test" on its own is fine as a noun when the product itself deals with tests.
The validator enforces this.

## Steps and expected results

- Steps are imperative and numbered by their order in the list: `Send POST /api/login with ...`.
- Put concrete values in `testData` and refer to them by name in the steps, for example
  `` Sign in with `testData.user` ``.
- Each `expected` item is one observable fact. Do not combine two checks in one sentence.
