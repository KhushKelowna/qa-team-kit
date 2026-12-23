import { describe, expect, it } from "vitest";
import { checkSource, folderArgs, isGuardedPath, resolveFolders } from "./guardrails.ts";

const rulesIn = (source: string, path = "tests/web/x.spec.ts") => checkSource(source, path).map((v) => v.rule);

describe("hard waits", () => {
  it("REQ-GUARD-001: flags waitForTimeout", () => {
    expect(rulesIn("await page.waitForTimeout(500);")).toEqual(["REQ-GUARD-001"]);
  });

  it("REQ-GUARD-001: flags setTimeout and a sleep helper", () => {
    expect(rulesIn("await new Promise((r) => setTimeout(r, 1000));")).toEqual(["REQ-GUARD-001"]);
    expect(rulesIn("await sleep(2000);")).toEqual(["REQ-GUARD-001"]);
  });

  it("REQ-GUARD-001: allows waiting for a locator or a response", () => {
    expect(rulesIn("await page.waitForResponse((r) => r.ok());\nawait expect(row).toBeVisible();")).toEqual([]);
  });
});

describe("skipped and focused tests", () => {
  it.each(["test.skip(", "test.only(", "test.fixme(", "test.describe.skip(", "test.describe.only(", "describe.only(", "it.skip("])(
    "REQ-GUARD-002: flags %s",
    (call) => {
      expect(rulesIn(`${call}"TC-BASKET-001: x", async () => {});`)).toEqual(["REQ-GUARD-002"]);
    },
  );

  it("REQ-GUARD-002: allows a plain test and test.describe", () => {
    expect(rulesIn('test.describe("x", () => { test("y", async () => {}); });')).toEqual([]);
  });
});

describe("hard-coded test data", () => {
  it.each(['fill("admin")', "type('secret')", "pressSequentially(`abc`)", 'selectOption("demo-shop")'])(
    "REQ-GUARD-003: flags a string literal in %s",
    (call) => {
      expect(rulesIn(`await field.${call};`)).toEqual(["REQ-GUARD-003"]);
    },
  );

  it("REQ-GUARD-003: allows a value from a variable", () => {
    expect(rulesIn("await field.fill(data.projectSlug);\nawait select.selectOption(branch);")).toEqual([]);
  });

  it("REQ-GUARD-003: allows Array.prototype.fill, which is not a form field", () => {
    expect(rulesIn('const s = Array<SeedStatus>(49).fill("passed");\nconst t = Array(3).fill("x");')).toEqual([]);
  });

  it("REQ-GUARD-003: still flags a field fill after a call", () => {
    expect(rulesIn('await form.field(2).fill("admin");')).toEqual(["REQ-GUARD-003"]);
  });

  it("REQ-GUARD-003: flags an absolute URL", () => {
    expect(rulesIn('await page.goto("https://shop.example.com/basket");')).toEqual(["REQ-GUARD-003"]);
  });
});

describe("locators in tests", () => {
  it.each(['page.locator("#x")', 'page.getByTestId("basket-table")', 'page.getByRole("button")', 'page.getByText("Apply")'])(
    "REQ-GUARD-004: flags %s in a test",
    (call) => {
      expect(rulesIn(`await ${call}.click();`)).toEqual(["REQ-GUARD-004"]);
    },
  );

  it("REQ-GUARD-004: allows locators in a page object", () => {
    expect(rulesIn('this.table = page.getByTestId("basket-table");', "src/pages/dashboard-page.ts")).toEqual([]);
  });

  it("REQ-GUARD-004: allows page objects to be used from a test", () => {
    expect(rulesIn("await dashboard.rowLinks.first().click();")).toEqual([]);
  });
});

describe("comments and reporting", () => {
  it("REQ-GUARD-005: ignores rules mentioned in comments", () => {
    const source = ["// Never use waitForTimeout here.", "/* test.skip( is blocked", " * page.waitForTimeout(1) */"].join("\n");
    expect(rulesIn(source)).toEqual([]);
  });

  it("REQ-GUARD-005: a comment marker inside a string hides nothing after it", () => {
    for (const first of [
      'await page.route("**/api/*", handler);',
      "const files = 'src/*.ts';",
      "const glob = `${dir}/*.ts`;",
      "const nested = `${pick({ a: `x` })}/*`;",
      "const marker = /[/*]/;",
      "run(); // reads src/*.ts",
      'const quote = "\\"/*";',
    ]) {
      expect(rulesIn(`${first}\nawait page.waitForTimeout(500);\ntest.only("x", run);`), first).toEqual(["REQ-GUARD-001", "REQ-GUARD-002"]);
    }
  });

  it("REQ-GUARD-005: still checks the code around a block comment, on the right line", () => {
    const source = "/* one\ntwo */ await page.waitForTimeout(1);\nconst half = total / 2; /* test.only( */ test.only('x', run);";
    expect(checkSource(source, "tests/a.spec.ts").map((v) => [v.rule, v.line])).toEqual([
      ["REQ-GUARD-001", 2],
      ["REQ-GUARD-002", 3],
    ]);
  });

  it("REQ-GUARD-005: ignores a comment line inside a template expression's code", () => {
    expect(rulesIn("const a = `${\n  // waitForTimeout(1)\n  b\n}`;")).toEqual([]);
  });

  it("REQ-GUARD-005: reads Windows line endings", () => {
    expect(checkSource('// test.only(\r\nconst a = "/*";\r\ntest.only("x", run);\r\n', "tests/a.spec.ts")).toMatchObject([
      { rule: "REQ-GUARD-002", line: 3, text: 'test.only("x", run);' },
    ]);
  });

  it("REQ-GUARD-003: flags a value on the line after the call", () => {
    expect(checkSource('await searchBox.fill(\n  "hello",\n);', "tests/a.spec.ts")).toMatchObject([
      { rule: "REQ-GUARD-003", line: 1, text: "await searchBox.fill(" },
    ]);
  });

  it("REQ-GUARD-001: flags the promise version of setTimeout, whatever it is renamed to", () => {
    expect(rulesIn('import { setTimeout as delay } from "node:timers/promises";')).toEqual(["REQ-GUARD-001"]);
  });

  it("REQ-GUARD-002: flags skipping from inside a test", () => {
    expect(rulesIn("testInfo.skip();")).toEqual(["REQ-GUARD-002"]);
    expect(rulesIn("test.info().fixme(true);")).toEqual(["REQ-GUARD-002"]);
  });

  it("REQ-GUARD-006: reports the line number and the offending text", () => {
    const [violation] = checkSource('test("x", async () => {\n  await page.waitForTimeout(100);\n});', "tests/a.spec.ts");
    expect(violation).toMatchObject({ rule: "REQ-GUARD-001", line: 2, text: "await page.waitForTimeout(100);" });
  });

  it("REQ-GUARD-006: reports every rule broken on one line", () => {
    expect(rulesIn('await page.getByTestId("q").fill("x"); await page.waitForTimeout(1);')).toEqual([
      "REQ-GUARD-001",
      "REQ-GUARD-003",
      "REQ-GUARD-004",
    ]);
  });
});

describe("which files are guarded", () => {
  it.each([
    "tests/web/dashboard.spec.ts",
    "src/pages/dashboard-page.ts",
    "/repo/tests/api/read-api.spec.ts",
    "tests/basket.spec.js",
    "tests/basket.spec.tsx",
    "tests/helpers.mjs",
    "tests\\windows\\basket.spec.ts",
  ])(
    "REQ-GUARD-006: guards %s",
    (path) => {
      expect(isGuardedPath(path)).toBe(true);
    },
  );

  it.each(["src/lib/guardrails.ts", "scripts/guard.ts", "docs/requirements.md", "src/pages/README.md", "contests/x.ts", "tests.ts"])(
    "REQ-GUARD-006: does not guard %s",
    (path) => {
      expect(isGuardedPath(path)).toBe(false);
    },
  );

  it("REQ-GUARD-006: checks nothing in an unguarded file", () => {
    expect(checkSource("await page.waitForTimeout(1);", "src/lib/guardrails.ts")).toEqual([]);
  });
});

describe("configured folders", () => {
  const folders = { tests: "e2e/specs", pages: "e2e/pages" };

  it("REQ-GUARD-006: guards the configured folders instead of the defaults", () => {
    expect(isGuardedPath("e2e/specs/basket.spec.ts", folders)).toBe(true);
    expect(isGuardedPath("e2e/pages/basket-page.ts", folders)).toBe(true);
    expect(isGuardedPath("tests/basket.spec.ts", folders)).toBe(false);
    expect(isGuardedPath("src/pages/basket-page.ts", folders)).toBe(false);
  });

  it("REQ-GUARD-006: accepts folders written with ./ or a trailing slash", () => {
    expect(isGuardedPath("e2e/specs/a.spec.ts", { tests: "./e2e/specs/", pages: "e2e/pages/" })).toBe(true);
  });

  it("REQ-GUARD-004: applies the locator rule only to the configured tests folder", () => {
    expect(checkSource('page.getByRole("button");', "e2e/specs/a.spec.ts", folders).map((v) => v.rule)).toEqual([
      "REQ-GUARD-004",
    ]);
    expect(checkSource('page.getByRole("button");', "e2e/pages/a-page.ts", folders)).toEqual([]);
  });

  it("REQ-GUARD-004: names the configured page objects folder in the locator message", () => {
    const [violation] = checkSource('page.getByRole("button");', "e2e/specs/a.spec.ts", folders);
    expect(violation?.message).toContain("e2e/pages");
  });
});

describe("folder arguments", () => {
  it("REQ-GUARD-009: keeps folders that were filled in", () => {
    expect(resolveFolders({ tests: "e2e", pages: "e2e/pages" })).toEqual({
      folders: { tests: "e2e", pages: "e2e/pages" },
      warnings: [],
    });
  });

  it("REQ-GUARD-009: falls back to the defaults for an unsubstituted placeholder", () => {
    const result = resolveFolders({ tests: "${user_config.tests_dir}", pages: "${user_config.pages_dir}" });
    expect(result.folders).toEqual({ tests: "tests", pages: "src/pages" });
    expect(result.warnings).toHaveLength(2);
    expect(result.warnings[0]).toContain("${user_config.tests_dir}");
  });

  it("REQ-GUARD-009: falls back to the default for a missing or empty folder", () => {
    const result = resolveFolders({ tests: "  ", pages: undefined });
    expect(result.folders).toEqual({ tests: "tests", pages: "src/pages" });
    expect(result.warnings).toHaveLength(1);
  });

  it("REQ-GUARD-009: still blocks a bad test when the placeholder was not substituted", () => {
    const { folders } = resolveFolders({ tests: "${user_config.tests_dir}", pages: "${user_config.pages_dir}" });
    expect(checkSource("await page.waitForTimeout(500);", "tests/a.spec.ts", folders)).not.toEqual([]);
  });
});

describe("where the hook gets its folders", () => {
  it("REQ-GUARD-010: uses the plugin options from the environment", () => {
    const env = { CLAUDE_PLUGIN_OPTION_TESTS_DIR: "e2e", CLAUDE_PLUGIN_OPTION_PAGES_DIR: "e2e/pages" };
    expect(folderArgs({}, env)).toEqual({ tests: "e2e", pages: "e2e/pages" });
  });

  it("REQ-GUARD-010: lets a command-line flag win over the environment", () => {
    expect(folderArgs({ tests: "spec" }, { CLAUDE_PLUGIN_OPTION_TESTS_DIR: "e2e" })).toEqual({ tests: "spec", pages: undefined });
  });

  it("REQ-GUARD-010: leaves the defaults to resolveFolders when no option is set", () => {
    expect(resolveFolders(folderArgs({}, {})).folders).toEqual({ tests: "tests", pages: "src/pages" });
  });
});
