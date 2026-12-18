import { describe, expect, it } from "vitest";
import { checkRepo, type RepoFiles } from "./plugin-check.ts";

const marketplace = {
  name: "qa-team-kit",
  owner: { name: "Owner" },
  plugins: [{ name: "qa-team-kit", source: "./plugins/qa-team-kit", description: "Kit" }],
};

const pluginJson = {
  name: "qa-team-kit",
  version: "0.1.0",
  description: "Kit",
  author: { name: "Owner" },
  repository: "https://github.com/owner/qa-team-kit",
  license: "MIT",
  userConfig: {
    specs_dir: { type: "string", title: "Specs", description: "Specs folder", default: "specs" },
  },
};

function skill(name: string, description = "Does a thing.", body = "Body."): string {
  return `---\nname: ${name}\ndescription: ${description}\n---\n\n${body}\n`;
}

function repo(overrides: RepoFiles = {}): RepoFiles {
  return {
    ".claude-plugin/marketplace.json": JSON.stringify(marketplace),
    "plugins/qa-team-kit/.claude-plugin/plugin.json": JSON.stringify(pluginJson),
    "plugins/qa-team-kit/skills/setup/SKILL.md": skill("setup"),
    "plugins/qa-team-kit/agents/test-designer.md": skill("test-designer", "Designs tests."),
    ...overrides,
  };
}

function rules(files: RepoFiles): string[] {
  return checkRepo(files).problems.map((p) => p.rule);
}

describe("checkRepo", () => {
  it("passes a valid repo and lists its skills and agents", () => {
    const result = checkRepo(repo());
    expect(result.problems).toEqual([]);
    expect(result.plugins).toEqual([
      { name: "qa-team-kit", version: "0.1.0", skills: ["setup"], agents: ["test-designer"] },
    ]);
  });

  it("REQ-PLUG-001: reports a missing or invalid marketplace file", () => {
    const missing = repo();
    delete missing[".claude-plugin/marketplace.json"];
    expect(rules(missing)).toEqual(["REQ-PLUG-001"]);
    expect(rules(repo({ ".claude-plugin/marketplace.json": "{ not json" }))).toEqual(["REQ-PLUG-001"]);
    expect(rules(repo({ ".claude-plugin/marketplace.json": JSON.stringify({ name: "x" }) }))).toEqual([
      "REQ-PLUG-001",
    ]);
  });

  it("REQ-PLUG-003: rejects an entry whose name differs from plugin.json", () => {
    const files = repo({
      "plugins/qa-team-kit/.claude-plugin/plugin.json": JSON.stringify({ ...pluginJson, name: "other" }),
    });
    expect(rules(files)).toContain("REQ-PLUG-003");
  });

  it("REQ-PLUG-003: rejects a source that is not ./plugins/<name>", () => {
    const files = repo({
      ".claude-plugin/marketplace.json": JSON.stringify({
        ...marketplace,
        plugins: [{ name: "qa-team-kit", source: "./kit" }],
      }),
    });
    expect(rules(files)).toContain("REQ-PLUG-003");
  });

  it("REQ-PLUG-003: rejects an entry whose plugin folder has no plugin.json", () => {
    const files = repo();
    delete files["plugins/qa-team-kit/.claude-plugin/plugin.json"];
    expect(rules(files)).toEqual(["REQ-PLUG-003"]);
  });

  it("REQ-PLUG-003: rejects a version on the marketplace entry", () => {
    const files = repo({
      ".claude-plugin/marketplace.json": JSON.stringify({
        ...marketplace,
        plugins: [{ name: "qa-team-kit", source: "./plugins/qa-team-kit", version: "0.1.0" }],
      }),
    });
    expect(rules(files)).toEqual(["REQ-PLUG-003"]);
  });

  it("REQ-PLUG-004: requires a MAJOR.MINOR.PATCH version and the metadata fields", () => {
    const noLicense: Partial<typeof pluginJson> = { ...pluginJson };
    delete noLicense.license;
    expect(
      rules(repo({ "plugins/qa-team-kit/.claude-plugin/plugin.json": JSON.stringify({ ...pluginJson, version: "1.0" }) })),
    ).toEqual(["REQ-PLUG-004"]);
    expect(rules(repo({ "plugins/qa-team-kit/.claude-plugin/plugin.json": JSON.stringify(noLicense) }))).toEqual([
      "REQ-PLUG-004",
    ]);
  });

  it("REQ-PLUG-005: rejects a skill whose name differs from its folder", () => {
    expect(rules(repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": skill("set-up") }))).toEqual(["REQ-PLUG-005"]);
  });

  it("REQ-PLUG-005: rejects a skill with no description or one over 1024 characters", () => {
    expect(rules(repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": "---\nname: setup\n---\nBody\n" }))).toEqual([
      "REQ-PLUG-005",
    ]);
    expect(rules(repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": skill("setup", "a".repeat(1025)) }))).toEqual([
      "REQ-PLUG-005",
    ]);
  });

  it("REQ-PLUG-005: rejects a skill or agent with no front matter", () => {
    expect(rules(repo({ "plugins/qa-team-kit/agents/test-designer.md": "Just text\n" }))).toEqual(["REQ-PLUG-005"]);
  });

  it("REQ-PLUG-005: rejects an agent whose name differs from its file", () => {
    expect(rules(repo({ "plugins/qa-team-kit/agents/test-designer.md": skill("designer") }))).toEqual([
      "REQ-PLUG-005",
    ]);
  });

  it("REQ-PLUG-006: rejects a file that names a known app under test", () => {
    const files = repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": skill("setup", "Does a thing.", "Read specs/flaky-test-radar/.") });
    expect(checkRepo(files).problems).toEqual([
      {
        rule: "REQ-PLUG-006",
        file: "plugins/qa-team-kit/skills/setup/SKILL.md",
        message: 'names a specific app under test ("flaky-test-radar")',
      },
    ]);
    expect(rules(repo({ "plugins/qa-team-kit/README.md": "Built for Flaky Test Radar." }))).toEqual(["REQ-PLUG-006"]);
  });

  it("REQ-PLUG-006: rejects absolute paths", () => {
    for (const path of ["/home/user/repo", "/Users/sam/repo", "C:\\work\\repo", "see /tmp/out.json"]) {
      expect(rules(repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": skill("setup", "Does a thing.", path) }))).toEqual([
        "REQ-PLUG-006",
      ]);
    }
  });

  it("REQ-PLUG-006: allows relative paths, URLs and plugin variables", () => {
    const body = "Run `${CLAUDE_PLUGIN_ROOT}/hooks/guard.ts` on `src/pages/` and see https://example.com/docs/x.";
    expect(rules(repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": skill("setup", "Does a thing.", body) }))).toEqual([]);
  });

  it("REQ-CFG-003: rejects a user_config reference to an undeclared option", () => {
    const body = "Specs are in ${user_config.specs_dir}, cases in ${user_config.cases_dir}.";
    expect(checkRepo(repo({ "plugins/qa-team-kit/skills/setup/SKILL.md": skill("setup", "Does a thing.", body) })).problems).toEqual([
      {
        rule: "REQ-CFG-003",
        file: "plugins/qa-team-kit/skills/setup/SKILL.md",
        message: 'uses ${user_config.cases_dir}, but plugin.json declares no option "cases_dir"',
      },
    ]);
  });
});
