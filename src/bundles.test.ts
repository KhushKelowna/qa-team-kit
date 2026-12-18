/** Runs the committed bundles the way Claude Code and CI run them (REQ-VAL-003, REQ-GUARD-007, 008). */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const SCRIPTS = join(ROOT, "plugins", "qa-team-kit", "scripts");
const DEMO = join(ROOT, "examples", "demo-shop");

function run(script: string, args: string[], input?: string) {
  return spawnSync(process.execPath, [join(SCRIPTS, script), ...args], {
    cwd: DEMO,
    input,
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: DEMO },
  });
}

const edit = (file: string, text: string) =>
  JSON.stringify({ tool_name: "Edit", tool_input: { file_path: join(DEMO, file), old_string: "x", new_string: text } });

describe("guard-hook.mjs", () => {
  it("REQ-GUARD-007: blocks an edit that breaks a guardrail with exit code 2", () => {
    const result = run("guard-hook.mjs", ["--tests", "tests", "--pages", "src/pages"], edit("tests/a.spec.ts", "await page.waitForTimeout(1);"));
    expect(result.status).toBe(2);
    expect(result.stderr).toContain("tests/a.spec.ts:1 REQ-GUARD-001");
  });

  it("REQ-GUARD-007: lets a clean edit and an unguarded file through", () => {
    expect(run("guard-hook.mjs", [], edit("tests/a.spec.ts", "await expect(basket.total).toBeVisible();")).status).toBe(0);
    expect(run("guard-hook.mjs", [], edit("src/lib/util.ts", "setTimeout(done, 1);")).status).toBe(0);
  });

  it("REQ-GUARD-006: uses the folders it is given", () => {
    const args = ["--tests", "e2e", "--pages", "e2e/pages"];
    expect(run("guard-hook.mjs", args, edit("tests/a.spec.ts", "test.only(")).status).toBe(0);
    expect(run("guard-hook.mjs", args, edit("e2e/a.spec.ts", "test.only(")).status).toBe(2);
  });

  it("REQ-GUARD-007: reports bad input without blocking", () => {
    const result = run("guard-hook.mjs", [], "not json");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("guard hook failed");
  });
});

describe("guard.mjs", () => {
  it("REQ-GUARD-008: passes on the example project", () => {
    const result = run("guard.mjs", ["--tests", "tests", "--pages", "src/pages"]);
    expect(result.stdout).toContain("Guardrails pass for 2 files");
    expect(result.status).toBe(0);
  });
});

describe("validate-cases.mjs", () => {
  it("REQ-VAL-003: passes on the example project with the default folders", () => {
    const result = run("validate-cases.mjs", []);
    expect(result.stdout).toContain("Checked 1 file and 13 cases: no problems.");
    expect(result.status).toBe(0);
  });

  it("REQ-VAL-003: fails when the specs folder is missing", () => {
    const result = run("validate-cases.mjs", ["--specs", "nope"]);
    expect(result.stderr).toContain("Specs folder not found: nope");
    expect(result.status).toBe(1);
  });
});
