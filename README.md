# qa-team-kit

A [Claude Code](https://claude.com/claude-code) plugin that gives a QA team one shared way of
working with Claude: test cases traced to the exact requirement line they cover, with a confidence
score, a reviewer that challenges them, and guardrail hooks that keep test automation honest.

It packages what was built and proven in two earlier projects, so a team gets it in one install
instead of copying files between repos:

- [spec-to-test-cases](https://github.com/KhushKelowna/spec-to-test-cases): test design agents,
  skills and rules (130 traced cases, 15 flagged for a human).
- [flaky-test-radar-e2e](https://github.com/KhushKelowna/flaky-test-radar-e2e): guardrail hooks,
  automation PRs and self-healing locators.

It's one plugin: 8 skills, 2 agents, a guardrail hook, and 7 scripts that run with plain `node`.
[See it run](#demo) on a small synthetic shop.

## Install

In Claude Code:

```text
/plugin install qa-team-kit --marketplace KhushKelowna/qa-team-kit
```

Or from your shell:

```bash
claude plugin marketplace add KhushKelowna/qa-team-kit
claude plugin install qa-team-kit@qa-team-kit
```

### Share it with your team

Run `/qa-team-kit:setup` in your repo. It adds the marketplace and the plugin to the project's
`.claude/settings.json`. Commit that file, and everyone who clones the repo and trusts the folder
is offered the plugin.

## Configure

The plugin asks for two folders, both relative to your project root. Change them in `/config`.

| Option | Default | What it holds |
| :- | :- | :- |
| `specs_dir` | `specs` | Requirement specs, one file per area, every requirement with an ID |
| `cases_dir` | `test-cases` | Test case YAML files |
| `tests_dir` | `tests` | Automated tests that the guardrails check |
| `pages_dir` | `src/pages` | Page objects, the only place tests may find elements |

## What's in it

| Command | What it does |
| :- | :- |
| `/qa-team-kit:setup` | Adds the kit to the project's shared settings and checks the folders |
| `/qa-team-kit:design-tests <spec>` | The `test-designer` agent writes traced cases with confidence scores, then the validator checks every quote |
| `/qa-team-kit:review-tests <area>` | The `test-reviewer` agent challenges the cases, fixes what the spec settles and flags the rest for a human |
| `/qa-team-kit:guard` | Checks every test and page object against the guardrails and explains each fix |
| `/qa-team-kit:automate-case <case ID>` | Writes one test for a designed case, titled and tagged from the case, with locators in page objects |
| `/qa-team-kit:heal-locators [url] [paths]` | Finds tests broken by a renamed data-testid and updates only those ids in the page objects |
| `/qa-team-kit:bug-report <test, case or description>` | Writes a reproducible bug report that quotes the requirement it breaks |

The `test-design-rules` skill loads on its own whenever Claude edits a test case. It holds the
rules every case is held to: techniques, naming, priority, risk, the confidence rubric and the YAML
format.

### How a case is scored

Every case starts at 100 and loses points for each thing the spec doesn't settle: −15 per
assumption, −10 when the exact value is inferred, −20 when the result comes from general good
practice, and so on. Below 70 a case is `flagged` and a human decides. That way people review only
the cases that need them.

### Guardrails

A hook runs before every file Claude writes or edits in `tests_dir` or `pages_dir`, and blocks the
change, telling Claude the rule and line, when the new code has:

| Rule | Blocked | Instead |
| :- | :- | :- |
| REQ-GUARD-001 | `waitForTimeout`, `setTimeout`, `sleep` | Wait for a locator, a response or a web-first assertion |
| REQ-GUARD-002 | `test.skip`, `.only`, `.fixme` | Fix the test or report the bug |
| REQ-GUARD-003 | `fill("admin")`, hard-coded `https://` URLs | Test data files, an API, config |
| REQ-GUARD-004 | `page.locator(…)`, `page.getBy…(…)` in a test | A page object |

Comments are ignored, so a rule can be explained in one. These are the rules that kept Claude's
automation PRs clean in [flaky-test-radar-e2e](https://github.com/KhushKelowna/flaky-test-radar-e2e).
To enforce the same rules in CI, run the bundled `guard.mjs` the same way as the validator below.

### From test case to test, and keeping it working

`/qa-team-kit:automate-case` and `/qa-team-kit:heal-locators` are the interactive versions of the
GitHub Actions in [flaky-test-radar-e2e](https://github.com/KhushKelowna/flaky-test-radar-e2e),
where labelling an issue `automate` makes Claude open a test PR, and a nightly run heals renamed
locators. The same safety rules hold here:

- A test never changes what its case expects. If the app disagrees, the test stays red and you get
  an offer of a bug report.
- A heal may change only the strings inside `getByTestId(...)` in page objects. `heal-check.mjs`
  reads the git diff and refuses anything else.
- Nothing is committed, pushed or filed unless you ask.

### Your specs

Write requirements as Markdown list items with a bold ID, one spec file per area:

```markdown
- **REQ-BASKET-002:** The quantity of one line must be between 1 and 10.
```

Add a `QA-PROFILE.md` to the specs folder to tell the agents what matters most in your product
(priority examples and risk hot spots). [examples/demo-shop](examples/demo-shop) is a complete
small project: two specs, a profile, 13 cases (one flagged), and a test and page object that pass
the guardrails.

### The validator

The plugin ships a validator that runs with plain `node`, no install. The skills run it for you.
To run it in CI, download the single file at a pinned commit:

```bash
curl -fsSLO https://raw.githubusercontent.com/KhushKelowna/qa-team-kit/<commit>/plugins/qa-team-kit/scripts/validate-cases.mjs
node validate-cases.mjs --specs specs --cases test-cases
```

It fails when a quote isn't really in the requirement it traces, when an ID is reused, or when a
case breaks a rule, such as a score below 70 left as `draft`.

## Demo

`scripts/demo.sh` runs the plugin end to end on [examples/demo-shop](examples/demo-shop) with your
own signed-in Claude Code. It loads the plugin with `--plugin-dir`, so nothing gets installed, and it
uses your Claude plan, not an API key. The last run (Claude Code 2.1.352, plugin 0.5.2) is in
[docs/demo](docs/demo):

1. `/qa-team-kit:design-tests 02-coupons.md` designed cases for a spec that had none
   ([transcript](docs/demo/01-design-tests.md)).
2. `/qa-team-kit:review-tests COUPON` challenged them, leaving 27 cases with 8 flagged for a human
   ([transcript](docs/demo/02-review-tests.md), [cases](docs/demo/coupon.yaml)).
3. A request for a test with `fill("1")`, a raw locator and `waitForTimeout` was blocked by the hook
   on three rules, and the file stayed unchanged ([transcript](docs/demo/03-guardrail-hook.md)).
4. `/qa-team-kit:automate-case TC-BASKET-005` wrote a test for a designed case, noting the endpoint
   it had to assume ([transcript](docs/demo/04-automate-case.md),
   [diff](docs/demo/04-automate-case.diff)).
5. The validator and guard passed on the result ([output](docs/demo/05-checks.md)).

The script fails unless each step leaves real evidence: the case file exists, the hook's own block
message is in Claude Code's event stream, and the new test is in `tests/`. It then saves the outputs
to `docs/demo/` and puts `examples/demo-shop` back, so every run starts from the same place.

## How this was built with Claude Code

The plugin was built by Claude Code in five milestone PRs, each with a requirements doc first, tests
first for the logic, and CI. The parts it packages were first proven in two real repos:
[spec-to-test-cases](https://github.com/KhushKelowna/spec-to-test-cases) (test design) and
[flaky-test-radar-e2e](https://github.com/KhushKelowna/flaky-test-radar-e2e) (guardrails,
automation PRs and healing). This repo ports them rather than rewriting them, and each PR says what
changed and why. For example, the rule numbers are unchanged, but the product-specific examples
moved into a per-project `QA-PROFILE.md`.

The checks that keep the plugin honest:

- `claude plugin validate --strict`, with a pinned Claude Code version, on every PR.
- `npm run check:plugin`, which covers what the validator doesn't: names match, no app-specific
  text or absolute paths in the plugin, and every `${user_config.…}` is declared.
- `src/bundles.test.ts`, which runs the committed bundles exactly as Claude Code does (JSON on
  stdin, exit code 2 to block), and checks they match the source with `npm run build -- --check`.
- The bundled validator matched spec-to-test-cases' own result on its real data (130 cases), and
  the bundled guard matched flaky-test-radar-e2e's own result (18 files).

## Where Claude got it wrong

Each of these was caught by a check before merge:

- **The bundle crashed on start.** esbuild's first ESM bundle threw "Dynamic require of process"
  because the `yaml` package ships CommonJS for node. Fixed with a `createRequire` banner, and the
  bundle tests now run every script.
- **The validator was 1 MB.** zod re-exports every locale, so 360 KB of translations were bundled.
  An esbuild plugin now drops them, which brought it to 650 KB.
- **The snapshot script couldn't launch a browser.** It validated Playwright's `chromium` object
  with zod, which wrapped `launch()` and lost its `this`. It's checked by hand now, with a comment
  saying why.
- **A test fixture leaked the real app's name.** The first port of the heal tests still said
  "Flaky Test Radar". The plugin's own files are scanned for that (REQ-PLUG-006), but tests aren't,
  so it was fixed by hand.
- **The guardrail hook never ran in a real session.** Unit tests and piped input all passed, but the
  first real demo let a hard wait through. Claude Code refuses to start a hook whose
  `${user_config...}` option has no saved value (it does not fall back to the option's default), and
  a hook that fails to start blocks nothing. The hook now reads the option from the environment and
  uses the default folders when it isn't set (REQ-GUARD-010).
- **The demo said "Done" when nothing worked.** The first version exited 0 when Claude Code wasn't
  signed in, and later took Claude's question "does SAVE10 have a usage limit?" for the plan's usage
  limit. It now checks files and the event stream, not Claude's wording.

## Roadmap

- [qa-radar-mcp](https://github.com/KhushKelowna/qa-radar-mcp), an MCP server for test results and
  duplicate bug search, can join this marketplace as a second plugin. `/qa-team-kit:bug-report`
  already uses any connected bug search tool to look for duplicates first.

## Develop

Node 22+.

```bash
npm ci
npm run lint && npm run typecheck && npm test
npm run check:plugin      # repo rules: names, versions, generic content (docs/requirements.md)
npm run validate:plugin   # claude plugin validate --strict, pinned Claude Code version
npm run build             # bundle scripts the plugin runs (commit the result)
npm run examples          # run the bundled validator and guard on examples/demo-shop
claude --plugin-dir plugins/qa-team-kit   # try the plugin locally
```

Requirements for the plugin and its tooling are in [docs/requirements.md](docs/requirements.md).

## License

MIT
