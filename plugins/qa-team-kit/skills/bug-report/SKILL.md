---
name: bug-report
description: Write a clear, reproducible bug report traced to the requirement it breaks, from a failing test, a test case ID or a description. Use when a test finds an app defect or the user asks for a bug report.
argument-hint: "<failing test, test case ID or short description>"
disable-model-invocation: true
---

Write a bug report for: `$ARGUMENTS`.

1. Gather the facts, and keep them separate from guesses:
   - From a failing test: run it once more to confirm it fails the same way, and read the error,
     the trace or screenshot paths, and the test code. A failure that comes and goes is reported
     as intermittent, with how many runs failed.
   - From a test case ID: read the case in `${user_config.cases_dir}/`.
   - From a description: ask for anything the template needs that you cannot find, such as the
     environment or the steps.
2. Find the requirement. Use the case's `traces`, or search `${user_config.specs_dir}/` for the
   behaviour. Quote the requirement line exactly in "Expected". If no requirement covers the
   behaviour, say so plainly in "Expected" and mark the report as a spec gap. Never invent an
   expected result.
3. Look for duplicates. If a tool for searching existing bugs is connected (for example an MCP
   server for the team's tracker), search with the title and the key error text, and list likely
   duplicates for the user before writing a new report.
4. Decide severity and priority with [severity.md](severity.md).
5. Fill in [template.md](template.md). Steps start from a known state and each step is one action.
   "Actual" is what was observed, word for word where there is a message. Leave out anything you
   did not see.
6. Never include secrets, tokens, passwords, cookies or personal data. Replace them with
   `<redacted>`. Use the synthetic test data from the case.
7. Show the report to the user. Save it as a file or file it in the tracker (for example with
   `gh issue create`) only when the user asks.
