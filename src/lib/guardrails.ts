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
    pattern: /\bwaitForTimeout\s*\(|\bsetTimeout\s*\(|\bsleep\s*\(|["'](?:node:)?timers\/promises["']/,
    message: () => "Hard wait. Wait for a locator, a response or a web-first assertion instead.",
  },
  {
    rule: "REQ-GUARD-002",
    pattern: /\b(?:test|it|describe)(?:\.describe)?\.(?:skip|only|fixme)\b|\b(?:testInfo|test\.info\(\))\.(?:skip|fixme)\b/,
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

/** After one of these, or at the start, a `/` opens a regular expression rather than dividing. */
const BEFORE_REGEX = /(?:^|[(,=:[!&|?{};>+*%~^-]|\b(?:return|typeof|case|await|yield))\s*$/;

/**
 * REQ-GUARD-005: the source without its comments, with the same line breaks. It reads strings,
 * templates and regular expressions as one piece, so a slash and a star inside one ("src/*.ts")
 * never starts a comment. A comment after code on the same line stays: only comment lines are ignored.
 */
function withoutComments(source: string): string {
  let out = "";
  let line = ""; // the kept text of the current line
  const templates: number[] = []; // open braces inside each `${...}` we are in
  const keep = (text: string) => {
    out += text;
    const newline = text.lastIndexOf("\n");
    line = newline === -1 ? line + text : text.slice(newline + 1);
  };
  /** The end of the template text that starts at `from`: after its backtick or its next `${`. */
  const templateEnd = (from: number): number => {
    for (let j = from; j < source.length; j++) {
      if (source[j] === "\\") j++;
      else if (source[j] === "`") return j + 1;
      else if (source.startsWith("${", j)) {
        templates.push(0);
        return j + 2;
      }
    }
    return source.length;
  };

  let i = 0;
  while (i < source.length) {
    const rest = source.slice(i, i + 2);
    const char = source.charAt(i);
    let end = i + 1;
    if (rest === "/*") {
      const close = source.indexOf("*/", i + 2);
      end = close === -1 ? source.length : close + 2;
      keep(source.slice(i, end).replace(/[^\n]/g, ""));
      i = end;
      continue;
    }
    if (rest === "//") {
      const newline = source.indexOf("\n", i);
      end = newline === -1 ? source.length : newline;
      if (line.trim() !== "") keep(source.slice(i, end));
      i = end;
      continue;
    }
    if (char === '"' || char === "'") {
      while (end < source.length && source[end] !== char && source[end] !== "\n") end += source[end] === "\\" ? 2 : 1;
      if (source[end] === char) end++;
    } else if (char === "`") {
      end = templateEnd(i + 1);
    } else if (char === "/" && BEFORE_REGEX.test(line)) {
      const regex = /^\/(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\[\n])+\//.exec(source.slice(i, i + 1000));
      if (regex) end = i + regex[0].length;
    } else if (templates.length > 0 && (char === "{" || char === "}")) {
      const depth = templates.pop() ?? 0;
      if (char === "{") templates.push(depth + 1);
      else if (depth > 0) templates.push(depth - 1);
      else end = templateEnd(i + 1);
    }
    keep(source.slice(i, end));
    i = end;
  }
  return out;
}

/** Returns every guardrail broken in `source`, by line and then by rule. */
export function checkSource(source: string, path: string, folders: GuardFolders = DEFAULT_FOLDERS): Violation[] {
  if (!isGuardedPath(path, folders)) return [];
  const inTests = isTestPath(path, folders);
  const violations: Violation[] = [];
  const code = withoutComments(source);
  const lines = code.split("\n");
  for (const check of CHECKS) {
    if (check.testsOnly && !inTests) continue;
    const seen = new Set<number>();
    for (const match of code.matchAll(new RegExp(check.pattern, "g"))) {
      const index = code.slice(0, match.index).split("\n").length - 1;
      if (seen.has(index)) continue;
      seen.add(index);
      violations.push({ rule: check.rule, line: index + 1, text: (lines[index] ?? "").trim(), message: check.message(folders) });
    }
  }
  violations.sort((a, b) => a.line - b.line || a.rule.localeCompare(b.rule));
  return violations;
}

export function formatViolations(path: string, violations: readonly Violation[]): string {
  return violations.map((v) => `${path}:${v.line} ${v.rule} ${v.message}\n    ${v.text}`).join("\n");
}
