/**
 * Prepares the brief for automating one test case (REQ-AUTO-001 to 004). Ported from
 * flaky-test-radar-e2e. Pure: case-brief.mjs reads the case files and the tests.
 */
import { stringify } from "yaml";
import { normaliseFolder, type GuardFolders } from "./guardrails.ts";
import type { TestCase } from "./test-cases/schema.ts";

const CASE_ID = /^TC-[A-Z][A-Z0-9-]*-\d{3,}$/;

/** REQ-AUTO-001: the one case ID in an argument, upper-cased, or null. */
export function parseCaseId(arg: string): string | null {
  // A sentence may end the ID with a full stop or comma ("automate TC-BASKET-005."), so drop one.
  const id = arg.trim().replace(/[.,;:]$/, "").toUpperCase();
  return CASE_ID.test(id) ? id : null;
}

const TITLE_START = /\b(?:test|it)(?:\.\w+)*\(\s*["'`](TC-[A-Z][A-Z0-9-]*-\d{3,}): /g;

/** REQ-AUTO-002: case IDs that start a test title in a test file's source. */
export function automatedCaseIds(source: string): string[] {
  return [...new Set([...source.matchAll(TITLE_START)].map((m) => m[1] ?? ""))].filter(Boolean);
}

const AUTOMATABLE_LEVELS = new Set(["api", "ui", "e2e"]);

/** REQ-AUTO-002: why this case cannot be automated here, or null when it can. */
export function automationProblem(id: string, cases: readonly TestCase[], automatedIds: readonly string[]): string | null {
  const testCase = cases.find((c) => c.id === id);
  if (!testCase) return `${id} is not a test case in the test cases folder. Check the ID.`;
  if (testCase.review.status === "rejected") return `${id} was rejected in review, so it is not automated.`;
  if (automatedIds.includes(id)) return `${id} is already automated.`;
  if (!AUTOMATABLE_LEVELS.has(testCase.level)) {
    return `${id} has level ${testCase.level}. This skill automates api, ui and e2e cases; ${testCase.level} cases belong in another suite.`;
  }
  return null;
}

/** REQ-AUTO-003, 004: the brief Claude automates from. */
export function renderBrief(testCase: TestCase, folders: GuardFolders): string {
  const title = `${testCase.id}: ${testCase.title}`;
  const tests = normaliseFolder(folders.tests);
  const pages = normaliseFolder(folders.pages);
  const flagged =
    testCase.review.status === "flagged"
      ? `\n> This case is still **flagged** for human review${testCase.review.notes ? `: ${testCase.review.notes}` : ""}. Tell the user before automating it.\n`
      : "";
  return `# Automate ${testCase.id}
${flagged}
Write one test for this test case.

\`\`\`yaml
${stringify(testCase).trimEnd()}
\`\`\`

## Rules

- Read the project's CLAUDE.md, its existing tests in \`${tests}/\`, its page objects in
  \`${pages}/\` and its fixtures and test data helpers first, and reuse what is there.
- Title the test exactly "${title}" and tag it \`{ tag: ["@${testCase.priority}"] }\`, plus any tags
  the project already uses (such as \`@smoke\` for read-only, fast tests).
- Put it in the spec file for its area in \`${tests}/\`. Find elements only through page objects in
  \`${pages}/\`; add locators there, by \`data-testid\` where the app has one.
- Set up the test's own data. Never rely on other tests or on demo data.
- If the case cannot be automated exactly as written, adapt it, explain how in a comment above the
  test, and never change what it expects.
- If the app does not behave as the case expects, do not weaken the test. Leave it failing and say
  so: it may be an app defect.
- The guardrail hook blocks hard waits, skipped tests, hard-coded test data and locators in tests.
  Do not work around it.
`;
}
