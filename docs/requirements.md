# Requirements for qa-team-kit

qa-team-kit is a Claude Code plugin for QA teams, published from this repo as a plugin
marketplace. These are the requirements for the plugin and the tooling that checks it.

Unit tests in `src/**/*.test.ts` name the ID they check, e.g.
`REQ-PLUG-003: rejects an entry whose name differs from plugin.json`.

## Packaging (`REQ-PLUG`)

- **REQ-PLUG-001:** The repo root is a marketplace named `qa-team-kit`
  (`.claude-plugin/marketplace.json`). It lists one plugin, `qa-team-kit`, whose files live in
  `plugins/qa-team-kit/`. A team installs it with
  `claude plugin marketplace add KhushKelowna/qa-team-kit` and
  `claude plugin install qa-team-kit@qa-team-kit`.
- **REQ-PLUG-002:** `claude plugin validate --strict` passes for the marketplace and for every
  plugin in it, with no warnings.
- **REQ-PLUG-003:** Every marketplace entry has the same `name` as its plugin's `plugin.json`, and a
  relative `source` of the form `./plugins/<name>` that exists. The version lives only in
  `plugin.json`, so an entry has no `version`.
- **REQ-PLUG-004:** `plugin.json` has a `version` in `MAJOR.MINOR.PATCH` form, a `description`, an
  `author`, a `repository` and a `license`.
- **REQ-PLUG-005:** Every skill is a folder `skills/<name>/SKILL.md` whose front matter `name` is
  the folder name and whose `description` is present and at most 1024 characters. Every agent in
  `agents/<name>.md` has front matter with the same `name` and a `description`.
- **REQ-PLUG-006:** The plugin is generic. No file in it names a specific app under test (the
  check keeps a list of known ones, starting with Flaky Test Radar), and no file contains an
  absolute path such as `/home/…`, `/Users/…` or `C:\…`. Project folders come from plugin options
  (REQ-CFG). Naming the plugin's own repository is fine.
- **REQ-PLUG-007:** `npm run check:plugin` fails on any problem in REQ-PLUG-003 to 006 or
  REQ-CFG-003 and prints
  each problem with its file. It prints the plugin's skills and agents when everything passes.

## Configuration (`REQ-CFG`)

- **REQ-CFG-001:** The plugin declares these options in `userConfig`, all relative to the project
  root: `specs_dir`, the folder that holds the requirement specs (default `specs`),
  `cases_dir`, the folder that holds the test case YAML files (default `test-cases`),
  `tests_dir`, the folder of automated tests (default `tests`), and `pages_dir`, the folder of
  page objects (default `src/pages`).
- **REQ-CFG-002:** Skills, agents and hooks refer to these folders only through
  `${user_config.<option>}`, never by a fixed path.
- **REQ-CFG-003:** Every `${user_config.KEY}` in a plugin file names an option that the plugin's
  `userConfig` declares.

## Team setup (`REQ-SETUP`)

- **REQ-SETUP-001:** `/qa-team-kit:setup` adds the marketplace (`extraKnownMarketplaces`) and the
  plugin (`enabledPlugins`) to the project's `.claude/settings.json`, so everyone who clones the
  repo and trusts the folder is offered the plugin. It keeps every key already in the file and
  changes nothing else.
- **REQ-SETUP-002:** `/qa-team-kit:setup` reports whether the configured specs and test case
  folders exist, and never creates or moves files outside `.claude/settings.json` without asking.

## Reading specs (`REQ-SPEC`)

Ported from spec-to-test-cases. The specs are the Markdown files directly inside `specs_dir`.

- **REQ-SPEC-001:** A requirement is a Markdown list item that starts with a bold ID and a colon,
  for example `- **REQ-LOGIN-001:** A user can sign in...`. The text runs until the next list
  item, heading or blank line, so a requirement can wrap over several lines.
- **REQ-SPEC-002:** Each parsed requirement keeps its ID, area (the part between `REQ-` and the
  number), text, spec file, line number and the heading it sits under.
- **REQ-SPEC-003:** A requirement whose text starts with `**Withdrawn**` is parsed and marked
  withdrawn. Its ID stays reserved.
- **REQ-SPEC-004:** The same ID appearing twice across the specs is an error that names both
  places.
- **REQ-SPEC-005:** Every `*.md` file directly in `specs_dir` is a spec file, read in file name
  order. `README.md` and `QA-PROFILE.md` are not spec files.

## Test case format (`REQ-FMT`)

Ported from spec-to-test-cases. The format is described in the plugin's
`skills/test-design-rules/test-case-format.md`.

- **REQ-FMT-001:** Test cases live in `cases_dir/*.yaml`, one file per spec area. Every file is
  checked against the schema, and each problem is reported with the file and the path inside it.
  A file's `spec` names a spec file in `specs_dir`.
- **REQ-FMT-002:** A case ID has the form `TC-<AREA>-<NNN>`, where `<AREA>` is the file's `area`
  and `<NNN>` is three or more digits. Case IDs are unique across all files.
- **REQ-FMT-003:** Every case traces to at least one requirement, and every traced requirement ID
  exists in the specs.
- **REQ-FMT-004:** Every trace quotes the requirement it covers. The quote must appear in that
  requirement's text, ignoring Markdown emphasis, code marks, case and runs of whitespace, and it
  must be at least three words long.
- **REQ-FMT-005:** Tracing a withdrawn requirement is an error.
- **REQ-FMT-006:** Confidence is a whole number from 0 to 100 with a written rationale.
- **REQ-FMT-007:** A case can only trace requirements from its own file's area, unless the trace
  is to a `REQ-GEN` requirement, which applies to the whole product.

## Validator (`REQ-VAL`)

- **REQ-VAL-001:** The validator checks every test case file against the specs and prints one line
  per problem as `file: case-id: message`.
- **REQ-VAL-002:** It exits with code 1 if there is any problem, and 0 otherwise. It ends with a
  one-line summary of files, cases and problems.
- **REQ-VAL-003:** It ships inside the plugin as one bundled file,
  `plugins/qa-team-kit/scripts/validate-cases.mjs`, that runs with plain `node` and no install:
  `node validate-cases.mjs --specs <dir> --cases <dir>`, both relative to the current folder and
  defaulting to `specs` and `test-cases`. A missing specs folder is an error; a missing cases
  folder means no cases.
- **REQ-VAL-004:** `npm run build` writes the bundle from `scripts/validate-cases.ts`, and
  `npm run build -- --check` fails if the committed bundle is out of date.

## Rule checks (`REQ-RULE`)

The rules in the plugin's `test-design-rules` skill guide Claude when it designs cases. The parts
that can be checked mechanically are enforced by the validator. The numbers are unchanged from
spec-to-test-cases.

- **REQ-RULE-001:** A case with a confidence score below 70 must not have review status
  `draft`. The designer sets it to `flagged`; a human later sets `approved` or `rejected`.
- **REQ-RULE-002:** A case with one or more `assumptions` cannot have a confidence score above 85.
- **REQ-RULE-003:** A case with risk `high` cannot have priority `P3`.
- **REQ-RULE-004:** A title is at most 100 characters, does not start with `Verify`, `Check`,
  `Ensure`, `Validate` or `Test that`, and does not contain the word `should`. Case is ignored.
- **REQ-RULE-005:** The confidence band is `high` for 90 to 100, `medium` for 70 to 89 and `low`
  for 0 to 69.

## Test design skills (`REQ-DESIGN`)

- **REQ-DESIGN-001:** `/qa-team-kit:design-tests <spec or area>` delegates to the
  `test-designer` agent, then runs the validator and reports the file, case counts, flagged cases
  and spec gaps.
- **REQ-DESIGN-002:** `/qa-team-kit:review-tests <file or area>` delegates to the `test-reviewer`
  agent, runs the validator, and reports findings with before and after counts.
- **REQ-DESIGN-003:** Both agents read the rules in the `test-design-rules` skill and, when it
  exists, the project's `specs_dir/QA-PROFILE.md`, which holds product-specific priority
  examples and risk hot spots. The plugin ships a template for it.
- **REQ-DESIGN-004:** Agents never set `review.status: approved`. Only a human does.
- **REQ-DESIGN-005:** `examples/` holds a small synthetic project (specs and cases) that CI
  validates with the bundled validator.

## Guardrails (`REQ-GUARD`)

Ported from flaky-test-radar-e2e. They apply to JavaScript and TypeScript files (`.ts`, `.tsx`,
`.js`, `.jsx`, `.mjs`, `.cjs`) under the project's tests folder and page objects folder, set by the
options `tests_dir` (default `tests`) and `pages_dir` (default `src/pages`). Claude Code enforces
them while editing (a `PreToolUse` hook) and CI can enforce them on every pull request with the
bundled `guard.mjs`.

- **REQ-GUARD-001:** No hard waits: `waitForTimeout`, `setTimeout` (also from
  `timers/promises`, under any name) or a `sleep` helper. Wait for a locator, a response or a web-first assertion instead.
- **REQ-GUARD-002:** No skipped or focused tests: `.skip`, `.only` or `.fixme` on `test`, `it` or
  `describe`, or `.skip` and `.fixme` on `testInfo` or `test.info()`.
- **REQ-GUARD-003:** No hard-coded test data: no string literal passed to `fill`, `type`,
  `pressSequentially` or `selectOption` (building a list with `Array(n).fill(...)` is fine), and no
  absolute `http(s)://` URL. Values come from test data files or an API, and the base URL from
  config.
- **REQ-GUARD-004:** Locators in the tests folder go through page objects. Tests do not call
  `page.locator`, `page.getByTestId` or other `page.getBy…` methods directly.
- **REQ-GUARD-005:** Lines that are comments are ignored, so a rule can be explained in a comment.
  Text that only looks like a comment, such as `/*` inside the string `"src/*.ts"`, does not hide
  the code after it.
- **REQ-GUARD-006:** The hook blocks a Write, Edit or MultiEdit whose new text breaks a rule, and
  tells Claude which rule and line. Files outside the two folders are not checked. A file path is
  matched relative to the project root, and a folder matches at any depth (`tests/` also matches
  `e2e/tests/`).
- **REQ-GUARD-007:** The hook runs as `node guard-hook.mjs` from the plugin's `hooks/hooks.json`,
  with no install. Hook input that is not a file edit is ignored. If
  the hook itself fails (bad input, a bug), it reports the error without blocking, so a broken hook
  can never lock Claude out of every file.
- **REQ-GUARD-008:** `node guard.mjs --tests <dir> --pages <dir>` checks every guarded file in the
  project, prints each violation as `file:line rule message`, and exits with code 1 if there is
  any. `/qa-team-kit:guard` runs it and explains the results.
- **REQ-GUARD-009:** A folder argument that is empty or still holds an unsubstituted
  `${...}` placeholder (for example when the plugin's options were not filled in) falls back to the
  default folder (`tests` or `src/pages`) with a warning on stderr. The guardrails never silently
  turn off because a folder could not be read.
- **REQ-GUARD-010:** The hook's command has no `${user_config...}` arguments, because Claude Code
  refuses to start a hook whose option has no saved value (it does not use the option's default),
  and a hook that does not start blocks nothing. The hook reads the folders from
  `CLAUDE_PLUGIN_OPTION_TESTS_DIR` and `CLAUDE_PLUGIN_OPTION_PAGES_DIR` when set; `--tests` and
  `--pages` flags win over them.

## Automating a test case (`REQ-AUTO`)

Ported from flaky-test-radar-e2e's `automate` workflow, as an interactive skill. A team that wants
the GitHub Actions version can copy it from that repo.

- **REQ-AUTO-001:** `/qa-team-kit:automate-case <case ID>` takes exactly one ID of the form
  `TC-<AREA>-<NNN>`, ignoring one trailing `.`, `,`, `;` or `:`. Anything else is refused before
  any file is read.
- **REQ-AUTO-002:** `case-brief.mjs` finds the case in `cases_dir` and refuses, with the reason, a
  case that does not exist, was `rejected` in review, is already automated (a test title in
  `tests_dir` starts with `<ID>: `), or has a level other than `api`, `ui` or `e2e`.
- **REQ-AUTO-003:** Otherwise it prints a brief: the case as YAML, the exact test title
  `<ID>: <title>`, the priority tag, and the rules below.
- **REQ-AUTO-004:** The skill writes one test for the case in `tests_dir`, with locators in page
  objects in `pages_dir`, never changes what the case expects, and explains any adaptation in a
  comment above the test. If the app does not do what the case expects, the test stays failing
  and the skill says it may be a defect. The guardrail hook applies to every edit.
- **REQ-AUTO-005:** The skill runs the project's own checks, the guard and the new test, and does
  not commit, push or open a pull request unless the user asks.

## Healing locators (`REQ-HEAL`)

Ported from flaky-test-radar-e2e's nightly heal, as an interactive skill.

- **REQ-HEAL-001:** `heal-brief.mjs --report <playwright json> --snapshot <json>` lists the
  data-testids that failed tests waited for (`getByTestId("…")` in an error message) and that the
  snapshot no longer has, with the tests that used them. A test whose last result passed or was
  skipped is healthy. It prints the brief, or says there is nothing to heal and exits 0.
- **REQ-HEAL-002:** For each broken id the brief names the three most similar ids in the snapshot,
  by shared words in the id and the first words of the visible text.
- **REQ-HEAL-003:** `testid-snapshot.mjs --base-url <url> --path <path>…` opens each page with the
  project's own Playwright, read-only, and writes every visible element with a `data-testid` (page,
  id, tag, text) as JSON. It needs `playwright` or `@playwright/test` installed in the project.
- **REQ-HEAL-004:** `heal-check.mjs --pages <dir>` reads the working tree's changes with git and
  fails unless every changed file is a page object in `pages_dir` and the only change is the
  string inside `getByTestId(...)`: no tests, assertions, waits or other code.
- **REQ-HEAL-005:** `/qa-team-kit:heal-locators` runs the tests, the snapshot and the brief, picks
  each replacement by what the element is (tag, text, page) and not only the closest name,
  changes nothing when no live element does the same job, and finishes only when `heal-check`
  passes and the failing tests pass.

## Bug reports (`REQ-BUG`)

- **REQ-BUG-001:** `/qa-team-kit:bug-report` writes a bug report from a failing test, a test case
  ID or a description, using the plugin's template: title, environment, steps, expected, actual,
  evidence, severity, priority, and the test case and requirement it breaks.
- **REQ-BUG-002:** Expected behaviour comes from the traced requirement, quoted. When there is no
  requirement for it, the report says so instead of inventing one.
- **REQ-BUG-003:** Severity and priority follow the rules in `bug-report/severity.md`. A defect in
  a `high` risk case is at least `major`.
- **REQ-BUG-004:** The skill shows the report and saves or files it only when the user asks. It
  never puts secrets, tokens or personal data in a report.
- **REQ-BUG-005:** When a tool for searching existing bugs is connected, the skill lists likely
  duplicates before writing a new report.

## Demo (`REQ-DEMO`)

- **REQ-DEMO-001:** `scripts/demo.sh` runs the plugin end to end on `examples/demo-shop` with a
  signed-in Claude Code and the plugin loaded with `--plugin-dir`, so nothing is installed in the
  user's settings and no API key is needed. It designs and reviews cases for `02-coupons.md`,
  shows the guardrail hook blocking a bad edit, automates one case, and re-runs the checks.
- **REQ-DEMO-002:** Each step's transcript is written to `docs/demo/`, and the files Claude wrote
  stay in `examples/demo-shop` for review. The guardrail step restores the test file it touched.
- **REQ-DEMO-003:** The demo refuses to start when Claude Code is not signed in, and exits 1 when
  any step fails. The guardrail step passes only if the test file is unchanged after Claude's
  attempt and the transcript mentions the guardrail.

## Continuous integration (`REQ-CI`)

- **REQ-CI-001:** Every pull request and every push to `main` runs lint, type check, unit tests,
  `npm run check:plugin`, `claude plugin validate --strict` on the marketplace and the plugin,
  `npm run build -- --check`, and the bundled validator and guard on `examples/`.
- **REQ-CI-002:** CI needs no secrets and no API key. The Claude Code version used to validate is
  pinned in `package.json`.
