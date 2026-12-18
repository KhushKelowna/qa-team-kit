---
name: review-tests
description: Challenge the test cases for one spec area with the test-reviewer agent, fix weak cases and flag the rest for a human.
argument-hint: "<test case file or area, e.g. login.yaml or LOGIN>"
arguments: [area]
disable-model-invocation: true
---

Review the test cases for `$area`.

1. Resolve `$area` to one file in `${user_config.cases_dir}/` by file name, name without
   extension, or the file's `area`. If nothing matches, list the files and stop.
2. Note the case count and flagged count before the review.
3. Delegate the review to the `test-reviewer` agent with the file and its spec. Do not review the
   cases yourself.
4. Run the validator from the project root:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-cases.mjs" --specs "${user_config.specs_dir}" --cases "${user_config.cases_dir}"
   ```

   If it fails, send the errors back to the agent, at most twice.
5. Show the user the findings table, the before and after counts, and the before and after example
   the agent chose. List every case that is now `flagged` with its question.
6. Offer to save the report as a Markdown file next to the test cases. Only write it if the user
   says yes.
