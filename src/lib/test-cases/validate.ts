import type { Requirement } from "../specs/parse-spec.ts";
import { ruleIssues } from "./rules.ts";
import { normalizeForQuote, TestCaseFileSchema, type TestCase } from "./schema.ts";

export { normalizeForQuote } from "./schema.ts";

/** Areas whose requirements apply to the whole product and can be traced from any file (REQ-FMT-007). */
const GLOBAL_AREAS = new Set(["GEN"]);

export interface TestCaseFileInput {
  path: string;
  data: unknown;
}

export interface Issue {
  file: string;
  caseId?: string;
  message: string;
}

/** Formats an issue as `file: case-id: message` (REQ-VAL-001). */
export function formatIssue(issue: Issue): string {
  return [issue.file, issue.caseId, issue.message].filter(Boolean).join(": ");
}

function caseIdAt(data: unknown, index: unknown): string | undefined {
  if (typeof data !== "object" || data === null || typeof index !== "number") return undefined;
  const cases = (data as { cases?: unknown }).cases;
  if (!Array.isArray(cases)) return undefined;
  const item: unknown = cases[index];
  if (typeof item !== "object" || item === null) return undefined;
  const id = (item as { id?: unknown }).id;
  return typeof id === "string" ? id : undefined;
}

function traceIssues(testCase: TestCase, area: string, byId: ReadonlyMap<string, Requirement>): string[] {
  const problems: string[] = [];
  for (const trace of testCase.traces) {
    const requirement = byId.get(trace.requirement);
    if (!requirement) {
      problems.push(`${trace.requirement} does not exist in the specs`);
    } else if (requirement.withdrawn) {
      problems.push(`${trace.requirement} is withdrawn`);
    } else if (requirement.area !== area && !GLOBAL_AREAS.has(requirement.area)) {
      problems.push(`${trace.requirement} belongs to area ${requirement.area}, not ${area}`);
    } else if (!normalizeForQuote(requirement.text).includes(normalizeForQuote(trace.quote))) {
      problems.push(`quote "${trace.quote}" is not in the text of ${trace.requirement}`);
    }
  }
  return problems;
}

/**
 * Checks test case files against the schema and the requirements
 * (REQ-FMT-001..007) and the rule checks (REQ-RULE-001..004). Pure: the caller reads the files and the specs.
 */
export function validateTestCaseFiles(
  files: readonly TestCaseFileInput[],
  requirements: readonly Requirement[],
): Issue[] {
  const issues: Issue[] = [];
  const byId = new Map(requirements.map((req) => [req.id, req]));
  const specFiles = new Set(requirements.map((req) => req.file));
  const seenCaseIds = new Map<string, string>();

  for (const { path, data } of files) {
    const parsed = TestCaseFileSchema.safeParse(data);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const where = issue.path.join(".");
        issues.push({
          file: path,
          caseId: issue.path[0] === "cases" ? caseIdAt(data, issue.path[1]) : undefined,
          message: where ? `${where}: ${issue.message}` : issue.message,
        });
      }
      continue;
    }

    const { area, spec, cases } = parsed.data;
    if (!specFiles.has(spec)) {
      issues.push({ file: path, message: `spec ${spec} is not a spec file in the specs folder` });
    }

    for (const testCase of cases) {
      const add = (message: string) => issues.push({ file: path, caseId: testCase.id, message });
      const prefix = `TC-${area}-`;
      if (!testCase.id.startsWith(prefix) || !/^\d+$/.test(testCase.id.slice(prefix.length))) {
        add(`case ID ${testCase.id} must start with ${prefix}`);
      }
      const firstUse = seenCaseIds.get(testCase.id);
      if (firstUse) add(`case ID ${testCase.id} is already used in ${firstUse}`);
      else seenCaseIds.set(testCase.id, path);
      traceIssues(testCase, area, byId).forEach(add);
      ruleIssues(testCase).forEach(add);
    }
  }
  return issues;
}
