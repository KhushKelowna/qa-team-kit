/** Runs the committed bundles the way Claude Code and CI run them (REQ-VAL-003, REQ-GUARD-007, 008, 010). */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const SCRIPTS = join(ROOT, "plugins", "qa-team-kit", "scripts");
const DEMO = join(ROOT, "examples", "demo-shop");

function run(script: string, args: string[], input?: string, cwd = DEMO, env: Record<string, string> = {}) {
  return spawnSync(process.execPath, [join(SCRIPTS, script), ...args], {
    cwd,
    input,
    encoding: "utf8",
    env: { ...process.env, CLAUDE_PROJECT_DIR: DEMO, ...env },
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

  it("REQ-GUARD-009: still blocks when the plugin options were not substituted", () => {
    const args = ["--tests", "${user_config.tests_dir}", "--pages", "${user_config.pages_dir}"];
    const result = run("guard-hook.mjs", args, edit("tests/a.spec.ts", "await page.waitForTimeout(1);"));
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('Using "tests"');
  });

  it("REQ-GUARD-010: reads the folders from the plugin options in the environment", () => {
    const env = { CLAUDE_PLUGIN_OPTION_TESTS_DIR: "e2e", CLAUDE_PLUGIN_OPTION_PAGES_DIR: "e2e/pages" };
    expect(run("guard-hook.mjs", [], edit("tests/a.spec.ts", "test.only("), DEMO, env).status).toBe(0);
    expect(run("guard-hook.mjs", [], edit("e2e/a.spec.ts", "test.only("), DEMO, env).status).toBe(2);
  });

  it("REQ-GUARD-010: the plugin's hook command passes no option placeholders", () => {
    const hooks = readFileSync(join(ROOT, "plugins", "qa-team-kit", "hooks", "hooks.json"), "utf8");
    expect(hooks).not.toContain("user_config");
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

describe("case-brief.mjs", () => {
  it("REQ-AUTO-003: prints the brief for a case that is not automated yet", () => {
    const result = run("case-brief.mjs", ["TC-BASKET-005"]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Title the test exactly "TC-BASKET-005: Quantity 11 is rejected with the quantity message"');
  });

  it("REQ-AUTO-002: refuses a case the example already automates", () => {
    const result = run("case-brief.mjs", ["TC-BASKET-008"]);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("TC-BASKET-008 is already automated.");
  });

  it("REQ-AUTO-001: refuses an argument that is not one case ID", () => {
    expect(run("case-brief.mjs", ["TC-BASKET-005", "TC-BASKET-006"]).status).toBe(1);
  });
});

describe("heal-brief.mjs", () => {
  const dir = mkdtempSync(join(tmpdir(), "heal-"));
  const snapshot = join(dir, "testids.json");
  writeFileSync(snapshot, JSON.stringify([{ page: "/", testId: "checkout-submit", tag: "button", text: "Checkout" }]));
  const report = (message: string) => {
    const file = join(dir, `report-${message.length}.json`);
    const spec = { title: "TC-BASKET-020: x", tests: [{ results: [{ status: "failed", errors: [{ message }] }] }] };
    writeFileSync(file, JSON.stringify({ suites: [{ specs: [spec] }] }));
    return file;
  };

  it("REQ-HEAL-001: prints a brief for a test id that is gone", () => {
    const result = run("heal-brief.mjs", ["--report", report("waiting for getByTestId('checkout-button')"), "--snapshot", snapshot]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("### `checkout-button`");
    expect(result.stdout).toContain("`checkout-submit` (button");
  });

  it("REQ-HEAL-001: says there is nothing to heal when no failure is a missing test id", () => {
    const result = run("heal-brief.mjs", ["--report", report("expect(received).toBe(expected)"), "--snapshot", snapshot]);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("nothing to heal");
  });
});

describe("heal-check.mjs", () => {
  function repo(): string {
    const dir = mkdtempSync(join(tmpdir(), "heal-check-"));
    const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, stdio: "ignore" });
    git("init", "-q");
    mkdirSync(join(dir, "src", "pages"), { recursive: true });
    mkdirSync(join(dir, "tests"));
    writeFileSync(join(dir, "src", "pages", "basket-page.ts"), 'this.submit = page.getByTestId("checkout-button");\n');
    writeFileSync(join(dir, "tests", "basket.spec.ts"), "await expect(basket.total).toHaveText(total);\n");
    git("add", ".");
    git("-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-qm", "init");
    return dir;
  }

  it("REQ-HEAL-004: accepts a change to a test id in a page object", () => {
    const dir = repo();
    writeFileSync(join(dir, "src", "pages", "basket-page.ts"), 'this.submit = page.getByTestId("checkout-submit");\n');
    const result = run("heal-check.mjs", ["--pages", "src/pages"], undefined, dir);
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
  });

  it("REQ-HEAL-004: refuses a change to a test", () => {
    const dir = repo();
    writeFileSync(join(dir, "tests", "basket.spec.ts"), "await expect(basket.total).toBeVisible();\n");
    const result = run("heal-check.mjs", ["--pages", "src/pages"], undefined, dir);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("tests/basket.spec.ts");
  });
});
