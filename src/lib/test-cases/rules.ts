import type { TestCase } from "./schema.ts";

/** Below this score a case needs a human (REQ-RULE-001, .claude/rules/confidence.md). */
export const REVIEW_THRESHOLD = 70;
/** Highest score a case with assumptions can have: one assumption costs 15 (REQ-RULE-002). */
export const MAX_SCORE_WITH_ASSUMPTIONS = 85;
export const MAX_TITLE_LENGTH = 100;
const FILLER_OPENINGS = ["verify", "check", "ensure", "validate", "test that"];

export type ConfidenceBand = "high" | "medium" | "low";

/** REQ-RULE-005 */
export function confidenceBand(score: number): ConfidenceBand {
  if (score >= 90) return "high";
  if (score >= REVIEW_THRESHOLD) return "medium";
  return "low";
}

/** Mechanical checks of the rule files for one schema-valid case (REQ-RULE-001..004). */
export function ruleIssues(testCase: TestCase): string[] {
  const issues: string[] = [];
  const { score } = testCase.confidence;

  if (score < REVIEW_THRESHOLD && testCase.review.status === "draft") {
    issues.push(
      `confidence ${score} is below ${REVIEW_THRESHOLD}, so review.status must be flagged, approved or rejected, not draft`,
    );
  }

  const assumptions = testCase.assumptions?.length ?? 0;
  if (assumptions > 0 && score > MAX_SCORE_WITH_ASSUMPTIONS) {
    issues.push(
      `confidence ${score} is above ${MAX_SCORE_WITH_ASSUMPTIONS}, but the case has ${assumptions} assumption${assumptions === 1 ? "" : "s"}`,
    );
  }

  if (testCase.risk === "high" && testCase.priority === "P3") {
    issues.push("a high-risk case cannot be P3");
  }

  const title = testCase.title.trim();
  const words = title.split(/\s+/);
  const filler = FILLER_OPENINGS.find((opening) => {
    const count = opening.split(" ").length;
    return words.slice(0, count).join(" ").toLowerCase() === opening;
  });
  if (filler) {
    const shown = words.slice(0, filler.split(" ").length).join(" ");
    issues.push(`title must not start with "${shown}"; start with what is done`);
  }
  if (/\bshould\b/i.test(title)) {
    issues.push('title must not contain "should"; state the outcome instead');
  }
  if (title.length > MAX_TITLE_LENGTH) {
    issues.push(`title is ${title.length} characters; keep it to ${MAX_TITLE_LENGTH}`);
  }
  return issues;
}
