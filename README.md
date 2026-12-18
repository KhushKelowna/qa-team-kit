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

> **Status:** milestone 1 of 5. The marketplace, the plugin manifest, `/qa-team-kit:setup` and CI
> are in place. Test design, guardrails and automation skills land in the next milestones.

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

## What's in it

| Command | What it does |
| :- | :- |
| `/qa-team-kit:setup` | Adds the kit to the project's shared settings and checks the folders |

## Develop

Node 22+.

```bash
npm ci
npm run lint && npm run typecheck && npm test
npm run check:plugin      # repo rules: names, versions, generic content (docs/requirements.md)
npm run validate:plugin   # claude plugin validate --strict, pinned Claude Code version
claude --plugin-dir plugins/qa-team-kit   # try the plugin locally
```

Requirements for the plugin and its tooling are in [docs/requirements.md](docs/requirements.md).

## License

MIT
