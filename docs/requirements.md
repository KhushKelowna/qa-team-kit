# Requirements for qa-team-kit

qa-team-kit is a Claude Code plugin for QA teams, published from this repo as a plugin
marketplace. These are the requirements for the plugin and the tooling that checks it.

Unit tests in `src/**/*.test.ts` name the ID they check, e.g.
`REQ-PLUG-003: rejects an entry whose name differs from plugin.json`.

## Packaging (`REQ-PLUG`)

- **REQ-PLUG-001:** The repo root is a marketplace named `qa-team-kit`
  (`.claude-plugin/marketplace.json`). It lists one plugin, `qa-team-kit`, whose files live in
  `plugins/qa-team-kit/`. A team installs it with
  `claude plugin marketplace add KhushKelowna/qa-team-kit` and
  `claude plugin install qa-team-kit@qa-team-kit`.
- **REQ-PLUG-002:** `claude plugin validate --strict` passes for the marketplace and for every
  plugin in it, with no warnings.
- **REQ-PLUG-003:** Every marketplace entry has the same `name` as its plugin's `plugin.json`, and a
  relative `source` of the form `./plugins/<name>` that exists. The version lives only in
  `plugin.json`, so an entry has no `version`.
- **REQ-PLUG-004:** `plugin.json` has a `version` in `MAJOR.MINOR.PATCH` form, a `description`, an
  `author`, a `repository` and a `license`.
- **REQ-PLUG-005:** Every skill is a folder `skills/<name>/SKILL.md` whose front matter `name` is
  the folder name and whose `description` is present and at most 1024 characters. Every agent in
  `agents/<name>.md` has front matter with the same `name` and a `description`.
- **REQ-PLUG-006:** The plugin is generic. No file in it names a specific app under test (the
  check keeps a list of known ones, starting with Flaky Test Radar), and no file contains an
  absolute path such as `/home/…`, `/Users/…` or `C:\…`. Project folders come from plugin options
  (REQ-CFG). Naming the plugin's own repository is fine.
- **REQ-PLUG-007:** `npm run check:plugin` fails on any problem in REQ-PLUG-003 to 006 or
  REQ-CFG-003 and prints
  each problem with its file. It prints the plugin's skills and agents when everything passes.

## Configuration (`REQ-CFG`)

- **REQ-CFG-001:** The plugin declares two options in `userConfig`, both relative to the project
  root: `specs_dir`, the folder that holds the requirement specs (default `specs`), and
  `cases_dir`, the folder that holds the test case YAML files (default `test-cases`).
- **REQ-CFG-002:** Skills and agents refer to these folders only through `${user_config.specs_dir}`
  and `${user_config.cases_dir}`, never by a fixed path.
- **REQ-CFG-003:** Every `${user_config.KEY}` in a plugin file names an option that the plugin's
  `userConfig` declares.

## Team setup (`REQ-SETUP`)

- **REQ-SETUP-001:** `/qa-team-kit:setup` adds the marketplace (`extraKnownMarketplaces`) and the
  plugin (`enabledPlugins`) to the project's `.claude/settings.json`, so everyone who clones the
  repo and trusts the folder is offered the plugin. It keeps every key already in the file and
  changes nothing else.
- **REQ-SETUP-002:** `/qa-team-kit:setup` reports whether the configured specs and test case
  folders exist, and never creates or moves files outside `.claude/settings.json` without asking.

## Continuous integration (`REQ-CI`)

- **REQ-CI-001:** Every pull request and every push to `main` runs lint, type check, unit tests,
  `npm run check:plugin` and `claude plugin validate --strict` on the marketplace and the plugin.
- **REQ-CI-002:** CI needs no secrets and no API key. The Claude Code version used to validate is
  pinned in `package.json`.
