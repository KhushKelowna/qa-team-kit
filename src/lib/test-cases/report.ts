import { parse, YAMLParseError } from "yaml";
import type { Issue, TestCaseFileInput } from "./validate.ts";

export type ParseResult = { ok: true; file: TestCaseFileInput } | { ok: false; issue: Issue };

/** Parses one test case file. Syntax errors become issues (REQ-FMT-001). */
export function parseTestCaseYaml(text: string, path: string): ParseResult {
  try {
    return { ok: true, file: { path, data: parse(text) as unknown } };
  } catch (error: unknown) {
    const line = error instanceof YAMLParseError ? error.linePos?.[0]?.line : undefined;
    const detail = error instanceof Error ? error.message.split("\n")[0] : String(error);
    return {
      ok: false,
      issue: { file: path, message: `invalid YAML${line ? ` at line ${line}` : ""}: ${detail}` },
    };
  }
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** One-line summary printed at the end of a validator run (REQ-VAL-002). */
export function summarize(counts: { files: number; cases: number; problems: number }): string {
  const problems = counts.problems === 0 ? "no problems" : plural(counts.problems, "problem");
  return `Checked ${plural(counts.files, "file")} and ${plural(counts.cases, "case")}: ${problems}.`;
}
