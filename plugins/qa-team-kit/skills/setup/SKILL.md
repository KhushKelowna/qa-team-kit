---
name: setup
description: Share qa-team-kit with the whole team by adding it to this project's .claude/settings.json, and check that the specs and test case folders exist. Use when someone asks to set up, share or roll out the QA team kit in a repo.
disable-model-invocation: true
---

Set up qa-team-kit for everyone who works in this repository.

1. Read `.claude/settings.json` at the project root. If it does not exist, start from `{}`. If it is
   not valid JSON, show the error and stop without changing it.
2. Add these entries, keeping every key that is already in the file:
   - `extraKnownMarketplaces.qa-team-kit` =
     `{ "source": { "source": "github", "repo": "KhushKelowna/qa-team-kit" } }`
   - `enabledPlugins["qa-team-kit@qa-team-kit"]` = `true`

   If both entries are already there with these values, say so and change nothing.
3. Write the file back with two-space indentation and a trailing newline. Do not touch any other
   file.
4. Check the two folders the plugin is configured to use:
   - Specs: `${user_config.specs_dir}`
   - Test cases: `${user_config.cases_dir}`

   For each, say whether it exists and how many files it holds. If one is missing, say which plugin
   option to change (`specs_dir` or `cases_dir`, in `/config`) or offer to create the folder. Only
   create it if the user says yes.
5. Tell the user to commit `.claude/settings.json`. Teammates who clone the repo and trust the
   folder are then offered the plugin.
