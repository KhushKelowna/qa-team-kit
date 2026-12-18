# qa-team-kit

A Claude Code plugin for QA teams, published from this repo as a marketplace. It packages the test
design agents, skills and rules from
[spec-to-test-cases](https://github.com/KhushKelowna/spec-to-test-cases) and the guardrail hooks and
automation skills from [flaky-test-radar-e2e](https://github.com/KhushKelowna/flaky-test-radar-e2e),
made generic so any team can install them.

## Layout

- `.claude-plugin/marketplace.json` is the marketplace. `plugins/qa-team-kit/` is the plugin.
- Skills in `plugins/qa-team-kit/skills/<name>/SKILL.md`, agents in `plugins/qa-team-kit/agents/`,
  hooks in `plugins/qa-team-kit/hooks/`.
- `docs/requirements.md` holds this repo's requirements (`REQ-PLUG`, `REQ-CFG`, `REQ-SETUP`,
  `REQ-SPEC`, `REQ-FMT`, `REQ-VAL`, `REQ-RULE`, `REQ-DESIGN`, `REQ-GUARD`, `REQ-AUTO`, `REQ-HEAL`, `REQ-BUG`, `REQ-CI`). Update it first when behaviour changes, and reference the IDs in test names.

## Plugin rules

- Keep the plugin generic: no app under test, company or person, and no absolute paths
  (REQ-PLUG-006). Project folders come from the `specs_dir`, `cases_dir`, `tests_dir` and
  `pages_dir` options, written as `${user_config.specs_dir}` in skills, agents and exec-form hook
  `args`.
- The guardrail hook (`hooks/hooks.json`, `src/lib/guardrails.ts`) matches flaky-test-radar-e2e's
  rules. Never relax a rule without asking. `src/bundles.test.ts` runs the committed bundles, so
  run `npm run build` before `npm test` after changing a script.
- Bump `version` in `plugin.json` when a change reaches users. Never set a version in
  `marketplace.json`.
- Scripts the plugin runs must work with plain `node` and no install step on the user's machine.
  Write them in `scripts/` and `src/lib/`, add them to `scripts/build.ts`, run `npm run build`, and
  commit the bundle in `plugins/qa-team-kit/scripts/`. Never edit a bundle by hand. Reference
  them through `${CLAUDE_PLUGIN_ROOT}`.
- The test design rules are in `plugins/qa-team-kit/skills/test-design-rules/`. Their numbers
  (confidence deductions, thresholds, priority and risk tables) match spec-to-test-cases; ask
  before changing them.
- `examples/demo-shop/` is a synthetic project. Run `npm run examples` after changing the
  validator or the rules.
- Port from the source repos rather than rewrite, and say in the PR what changed and why.

## Stack

- TypeScript (strict, ES modules, `tsx`), Vitest, ESLint, `yaml`, `zod`, `esbuild` (bundling). Node 22+.
- `@anthropic-ai/claude-code` is a dev dependency only for `claude plugin validate`.
- Pure logic in `src/lib/` with unit tests written first. Scripts in `scripts/` stay thin.
- No `any`. Validate external input with zod at the boundary.

## Commands

- `npm run lint` / `npm run typecheck` / `npm test` / `npm run check:plugin` / `npm run validate:plugin`
- `npm run build [-- --check]` / `npm run examples`
- Run all of them before every commit. CI runs all of them. Never merge with CI red or running.

## Git workflow

- One milestone per branch (`milestone-N/<topic>`) and PR. Small Conventional Commits
  (`feat:`, `fix:`, `test:`, `docs:`, `chore:`, `ci:`). Keep the `Co-Authored-By: Claude` trailer.
- PR descriptions list the requirement IDs covered and how the change was verified.

## Where Claude should ask instead of guessing

- Changing the confidence rubric, priority or risk rules carried over from spec-to-test-cases.
- Relaxing a guardrail.
- New dependencies beyond the stack above.
- Anything that would put real company data, tests or code in this repo. Everything is synthetic.
