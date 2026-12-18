---
name: design-tests
description: Design test cases traced to quoted requirement lines, with confidence scores, for one spec, using the test-designer agent.
argument-hint: "<spec file or area, e.g. 01-login.md or LOGIN> [design screenshot path]"
arguments: [spec, screenshot]
disable-model-invocation: true
---

Design test cases for the spec `$spec`.

1. Resolve `$spec` to one spec file in `${user_config.specs_dir}/` (every `.md` file there except
   `README.md` and `QA-PROFILE.md`). Accept a file name (`01-login.md`), a name without the number
   (`login`) or an area (`LOGIN`, matching the requirement IDs in the file). If the folder does not
   exist, say so and point to the `specs_dir` option in `/config`. If nothing matches, or more than
   one file does, list the spec files and stop.
2. Delegate the design to the `test-designer` agent. Pass it the resolved spec file and, if given,
   the screenshot path `$screenshot`. Do not design the cases yourself.
3. When it returns, run the validator yourself from the project root:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-cases.mjs" --specs "${user_config.specs_dir}" --cases "${user_config.cases_dir}"
   ```

   If it fails, send the errors back to the `test-designer` agent to fix, at most twice. Then stop
   and show the remaining errors.
4. Show the user:
   - The file written and the case count, with how many are flagged for human review.
   - The flagged cases as a table: ID, title, confidence and the main reason.
   - The spec gaps the agent found, as questions for the product owner.
5. Remind the user that every case is `draft` or `flagged` until a human reviews it, and that
   `/qa-team-kit:review-tests` can challenge the cases first. If the project has no
   `${user_config.specs_dir}/QA-PROFILE.md`, mention that one would make priority and risk more
   consistent, and that the template is in the `test-design-rules` skill.
