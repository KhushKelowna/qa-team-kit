---
name: heal-locators
description: Find tests that fail because the app renamed or removed a data-testid, and update only those data-testids in the page objects. Use when UI tests start failing on locators after an app change.
argument-hint: "[app base URL] [paths to snapshot, e.g. / /basket]"
disable-model-invocation: true
---

Heal broken data-testid locators. A heal changes only data-testid strings in page objects. It
never touches tests, assertions or waits. Arguments: `$ARGUMENTS`.

1. Check the working tree is clean with `git status`. If not, ask the user to commit or stash
   first, because the final check reads every change.
2. Find the app's address: the first argument, or the project's test config (`baseURL`). Find the
   pages to snapshot: the other arguments, or the pages the failing tests open. Ask if neither is
   clear. Use a local or test environment the tests already run against. Never write to an app
   while healing.
3. Run the UI tests with Playwright's JSON reporter into a file outside the project, for example
   `npx playwright test --reporter=json > "${TMPDIR:-/tmp}/qa-heal-results.json"` (add the project's
   usual project or grep options).
4. Snapshot the visible data-testids on those pages, read-only, with the project's Playwright:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/testid-snapshot.mjs" --base-url <url> --path <path> --path <path> --out "${TMPDIR:-/tmp}/qa-heal-testids.json"
   ```

5. Write the brief:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/heal-brief.mjs" --report "${TMPDIR:-/tmp}/qa-heal-results.json" --snapshot "${TMPDIR:-/tmp}/qa-heal-testids.json" --pages "${user_config.pages_dir}"
   ```

   If it says there is nothing to heal, the failures are not locator problems. Report them to the
   user as possible defects or test bugs, and stop.
6. For each broken id, pick the replacement by what the element is (tag, text, page), not only by
   the closest name. If no element on the page does the same job, change nothing for that id: the
   app may have lost a feature, which is a defect for a human.
7. Edit only the data-testid strings inside `getByTestId(...)` in `${user_config.pages_dir}/`.
   Then confirm the change is only that:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/heal-check.mjs" --pages "${user_config.pages_dir}"
   ```

   If it fails, undo what it names and try again.
8. Re-run the failing tests. Report a table of each broken id, its replacement and why, the ids
   left alone and why, and the test results. Do not commit or push unless the user asks.
