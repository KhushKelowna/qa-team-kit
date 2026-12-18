---
name: automate-case
description: Automate one designed test case as a test in this project, with locators in page objects and the guardrails on. Use when asked to automate a test case by its ID.
argument-hint: "<test case ID, e.g. TC-LOGIN-001>"
arguments: [id]
disable-model-invocation: true
---

Automate the test case `$id`.

1. Get the brief. Run from the project root, passing the ID exactly as given:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/case-brief.mjs" --cases "${user_config.cases_dir}" --tests "${user_config.tests_dir}" --pages "${user_config.pages_dir}" "$id"
   ```

   If it fails, show its message and stop. It refuses an ID that is not one case ID, a case that
   does not exist, was rejected, is already automated, or is `unit` or `mobile` level.
   If the brief says the case is still flagged, ask the user whether to go ahead before writing
   anything.
2. Follow the brief's rules. Read the project's CLAUDE.md, its test config, existing tests, page
   objects, fixtures and test data helpers first, and reuse what is there. Read the requirement the
   case traces in `${user_config.specs_dir}/` so the test checks what the requirement says.
3. Write the one test. Add any locators it needs to page objects in `${user_config.pages_dir}/`.
   The guardrail hook blocks hard waits, skipped tests, hard-coded test data and locators in
   tests. If it blocks an edit, fix the code. Never work around it.
4. Run the project's own checks (lint, type check, unit tests, whatever its CLAUDE.md or
   package.json lists), the guardrails, and the new test on its own:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/guard.mjs" --tests "${user_config.tests_dir}" --pages "${user_config.pages_dir}"
   ```

5. If the new test fails because the app does not do what the case expects, do not weaken the
   test or its expected results. Leave it failing, and tell the user it may be an app defect.
   Offer `/qa-team-kit:bug-report`.
6. Report: the files changed, how the test sets up its data, any adaptation of the case and why,
   and the test result. Do not commit, push or open a pull request unless the user asks.
