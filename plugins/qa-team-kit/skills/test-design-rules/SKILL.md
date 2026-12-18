---
name: test-design-rules
description: The team's rules for test cases traced to requirements - techniques, naming, priority, risk, the confidence rubric and the YAML format. Use whenever you write, edit or review a test case YAML file, or decide a case's priority, risk or confidence score.
---

These rules are the standard every test case is held to. Read the files that apply before you
write or change a case, and follow them exactly.

| File | Decides |
| --- | --- |
| [test-design.md](test-design.md) | Ground rules, which cases a requirement needs, `technique`, `level` and traces |
| [naming.md](naming.md) | `id`, `title`, `steps` and `expected` wording |
| [priority.md](priority.md) | `priority` |
| [risk.md](risk.md) | `risk` |
| [confidence.md](confidence.md) | `confidence.score`, `rationale` and when a case is `flagged` |
| [test-case-format.md](test-case-format.md) | The YAML format and every field |

## Where things are in this project

- Specs: `${user_config.specs_dir}/`. Every `.md` file there except `README.md` and
  `QA-PROFILE.md` is a spec, with requirements written as `- **REQ-<AREA>-<NNN>:** text`.
- Test cases: `${user_config.cases_dir}/<area in lower case>.yaml`, one file per spec area.
- Product profile: `${user_config.specs_dir}/QA-PROFILE.md`, if it exists. It names what matters
  most in this product: examples for each priority and the risk hot spots. Read it together with
  `priority.md` and `risk.md`. When it is missing, use the general rules and say in your report
  that a profile would make priority and risk more consistent. The template is
  [qa-profile-template.md](qa-profile-template.md).

## The validator

The parts of these rules that can be checked mechanically are enforced by the validator. Run it
from the project root after every change to a test case file, and fix everything it reports:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/validate-cases.mjs" --specs "${user_config.specs_dir}" --cases "${user_config.cases_dir}"
```

It checks that every quote is really in the requirement it traces, that IDs are unique, and the
rules marked "the validator enforces" in these files.
