---
name: guard
description: Check every automated test and page object in this project against the qa-team-kit guardrails (no hard waits, no skipped tests, no hard-coded test data, locators only in page objects) and explain how to fix each violation.
disable-model-invocation: true
---

Check this project's test code against the guardrails.

1. Run from the project root:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/guard.mjs" --tests "${user_config.tests_dir}" --pages "${user_config.pages_dir}"
   ```

2. If it reports `0 files`, the folders are probably wrong. Say which folders were checked and point
   to the `tests_dir` and `pages_dir` options in `/config`.
3. If it passes, say so in one line with the file count.
4. If it fails, group the violations by rule and show a table: file and line, rule, and the fix.
   The fixes:
   - **Hard wait (REQ-GUARD-001):** wait for a locator, a response or a web-first assertion.
   - **Skipped or focused test (REQ-GUARD-002):** fix the test or report the app defect. Never
     hide a failing test.
   - **Hard-coded test data (REQ-GUARD-003):** move the value to a test data file or read it from
     an API, and take URLs from config.
   - **Locator in a test (REQ-GUARD-004):** add the locator to a page object in
     `${user_config.pages_dir}/` and use it from the test.
5. Offer to fix the violations. Never relax a rule to make the check pass. Comment lines are
   ignored by the check, so a comment can explain an exception, but the code itself must follow
   the rule.
6. To enforce the same check in CI, the user can download `guard.mjs` from the plugin's repository
   at a pinned commit and run it with the same arguments. It exits with code 1 on any violation.
