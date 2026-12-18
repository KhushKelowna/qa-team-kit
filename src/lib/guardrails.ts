/**
 * Guardrails for test code (REQ-GUARD-001 to 007). Ported from flaky-test-radar-e2e with
 * configurable folders. Pure: the hook and the guard CLI do the I/O.
 */
export type GuardRule = "REQ-GUARD-001" | "REQ-GUARD-002" | "REQ-GUARD-003" | "REQ-GUARD-004";

export interface Violation {
  rule: GuardRule;
  line: number;
  text: string;
  message: string;
}

/** Folders relative to the project root (REQ-CFG-001). */
export interface GuardFolders {
  tests: string;
  pages: string;
}

export const DEFAULT_FOLDERS: GuardFolders = { tests: "tests", pages: "src/pages" };

/**
 * Picks the folder arguments for the hook (REQ-GUARD-010): a command-line flag wins, then the
 * plugin option that Claude Code passes to plugin hooks as CLAUDE_PLUGIN_OPTION_<KEY>, then nothing
 * (resolveFolders then uses the default).
 */
export function folderArgs(
  flags: { tests?: string | undefined; pages?: string | undefined },
  env: Readonly<Record<string, string | undefined>>,
): { tests?: string | undefined; pages?: string | undefined } {
  const option = (key: string) => env[`CLAUDE_PLUGIN_OPTION_${key.toUpperCase()}`] ?? env[`CLAUDE_PLUGIN_OPTION_${key}`];
  return { tests: flags.tests ?? option("tests_dir"), pages: flags.pages ?? option("pages_dir") };
}

/**
 * Turns the hook's and CLI's folder arguments into folders (REQ-GUARD-009). A blank value or one
 * that still holds a `${...}` placeholder falls back to the default with a warning, so the
 * guardrails never silently guard a folder that does not exist. A missing value uses the default.
 */
export function resolveFolders(args: { tests?: string | undefined; pages?: string | undefined }): {
  folders: GuardFolders;
  warnings: string[];
} {
  const warnings: string[] = [];
  const pick = (key: keyof GuardFolders): string => {
    const value = args[key];
    if (value === undefined) return DEFAULT_FOLDERS[key];
    if (value.trim() === "" || value.includes("${")) {
      warnings.push(
        `qa-team-kit: --${key} "${value}" is not a folder (plugin option not set?). Using "${DEFAULT_FOLDERS[key]}".`,
      );
      return DEFAULT_FOLDERS[key];
    }
    return value;
  };
  return { folders: { tests: pick("tests"), pages: pick("pages") }, warnings };
}

interface Check {
  rule: GuardRule;
  pattern: RegExp;
  message: (folders: GuardFolders) => string;
  testsOnly?: boolean;
}

const CHECKS: readonly Check[] = [
  {
    rule: "REQ-GUARD-001",
    pattern: /\bwaitForTimeout\s*\(|\bsetTimeout\s*\(|\bsleep\s*\(/,
    message: () => "Hard wait. Wait for a locator, a response or a web-first assertion instead.",
  },
  {
    rule: "REQ-GUARD-002",
    pattern: /\b(?:test|it|describe)(?:\.describe)?\.(?:skip|only|fixme)\b/,
    message: () => "Skipped or focused test. Fix the test or the app; do not hide it.",
  },
  {
    rule: "REQ-GUARD-003",
    // Array(n).fill("x") builds a list and is not a form field, so it is allowed.
    pattern: /(?<!\bArray(?:<[^>]*>)?\([^()]*\))\.(?:fill|type|pressSequentially|selectOption)\(\s*["'`]|["'`]https?:\/\//,
    message: () => "Hard-coded test data. Take values from test data files or an API, and URLs from config.",
  },
  {
    rule: "REQ-GUARD-004",
    pattern: /\bpage\.(?:locator|getBy[A-Z]\w*|\$\$?)\s*\(/,
    message: (folders) => `Locator in a test. Add it to a page object in ${folders.pages}/ and use that.`,
    testsOnly: true,
  },
];

export const SOURCE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/;

const normalisePath = (path: string) => path.replaceAll("\\", "/");

/** `./e2e/specs/` and `e2e\specs` both become `e2e/specs`. */
export const normaliseFolder = (folder: string) =>
  normalisePath(folder.trim()).replace(/^(?:\.\/)+/, "").replace(/\/+$/, "");

export function inFolder(path: string, folder: string): boolean {
  const dir = normaliseFolder(folder);
  if (dir === "") return false;
  const p = normalisePath(path);
  return p.startsWith(`${dir}/`) || p.includes(`/${dir}/`);
}

const isTestPath = (path: string, folders: GuardFolders) => SOURCE_FILE.test(path) && inFolder(path, folders.tests);

/** REQ-GUARD-006: only JavaScript and TypeScript under the tests and page objects folders. */
export function isGuardedPath(path: string, folders: GuardFolders = DEFAULT_FOLDERS): boolean {
  return SOURCE_FILE.test(path) && (inFolder(path, folders.tests) || inFolder(path, folders.pages));
}

/** REQ-GUARD-005: returns each line's code with comments removed, keeping line numbers. */
function codeLines(source: string): string[] {
  let inBlock = false;
  return source.split(/\r?\n/).map((raw) => {
    let line = raw;
    if (inBlock) {
      const end = line.indexOf("*/");
      if (end === -1) return "";
      inBlock = false;
      line = line.slice(end + 2);
    }
    if (line.trim().startsWith("//")) return "";
    const start = line.indexOf("/*");
    if (start !== -1) {
      const end = line.indexOf("*/", start + 2);
      if (end === -1) inBlock = true;
      line = line.slice(0, start) + (end === -1 ? "" : line.slice(end + 2));
    }
    return line;
  });
}

/** Returns every guardrail broken in `source`, by line and then by rule. */
export function checkSource(source: string, path: string, folders: GuardFolders = DEFAULT_FOLDERS): Violation[] {
  if (!isGuardedPath(path, folders)) return [];
  const inTests = isTestPath(path, folders);
  const violations: Violation[] = [];
  codeLines(source).forEach((code, index) => {
    for (const check of CHECKS) {
      if (check.testsOnly && !inTests) continue;
      if (check.pattern.test(code)) {
        violations.push({ rule: check.rule, line: index + 1, text: code.trim(), message: check.message(folders) });
      }
    }
  });
  return violations;
}

export function formatViolations(path: string, violations: readonly Violation[]): string {
  return violations.map((v) => `${path}:${v.line} ${v.rule} ${v.message}\n    ${v.text}`).join("\n");
}
