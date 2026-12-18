import { describe, expect, it } from "vitest";
import { confidenceBand, ruleIssues } from "./rules.ts";
import { TestCaseSchema, type TestCase } from "./schema.ts";

function testCase(overrides: Record<string, unknown> = {}): TestCase {
  return TestCaseSchema.parse({
    id: "TC-INGEST-001",
    title: "Upload with a wrong token returns 401",
    traces: [{ requirement: "REQ-INGEST-001", quote: "wrong token returns HTTP 401" }],
    technique: "negative",
    level: "api",
    priority: "P1",
    risk: "high",
    steps: ["Send POST /api/runs with a wrong token"],
    expected: ["The response status is 401"],
    confidence: { score: 90, rationale: "Stated exactly." },
    ...overrides,
  });
}

const confidence = (score: number) => ({ score, rationale: "r" });

describe("ruleIssues", () => {
  it("REQ-RULE-001..004: a well-formed case has no issues", () => {
    expect(ruleIssues(testCase())).toEqual([]);
  });

  it("REQ-RULE-001: a draft case below 70 confidence must be flagged", () => {
    expect(ruleIssues(testCase({ confidence: confidence(69) }))).toEqual([
      "confidence 69 is below 70, so review.status must be flagged, approved or rejected, not draft",
    ]);
  });

  it.each(["flagged", "approved", "rejected"])("REQ-RULE-001: a low-confidence case may be %s", (status) => {
    expect(ruleIssues(testCase({ confidence: confidence(40), review: { status } }))).toEqual([]);
  });

  it("REQ-RULE-001: a draft case at exactly 70 is fine", () => {
    expect(ruleIssues(testCase({ confidence: confidence(70) }))).toEqual([]);
  });

  it("REQ-RULE-002: a case with assumptions cannot score above 85", () => {
    expect(ruleIssues(testCase({ assumptions: ["10 MB means 10,000,000 bytes"], confidence: confidence(86) }))).toEqual([
      "confidence 86 is above 85, but the case has 1 assumption",
    ]);
  });

  it("REQ-RULE-002: a case with assumptions may score exactly 85", () => {
    expect(ruleIssues(testCase({ assumptions: ["x is y"], confidence: confidence(85) }))).toEqual([]);
  });

  it("REQ-RULE-003: a high-risk case cannot be P3", () => {
    expect(ruleIssues(testCase({ priority: "P3" }))).toEqual(["a high-risk case cannot be P3"]);
  });

  it("REQ-RULE-003: a low-risk case may be P3", () => {
    expect(ruleIssues(testCase({ risk: "low", priority: "P3" }))).toEqual([]);
  });

  it.each(["Verify upload works", "check the label", "Test that 401 is returned", "Ensure scores round", "VALIDATE input"])(
    "REQ-RULE-004: rejects the filler opening in %j",
    (title) => {
      expect(ruleIssues(testCase({ title }))).toEqual([expect.stringMatching(/^title must not start with/)]);
    },
  );

  it.each(["Test with 4 counted results has no score", "Test endpoint returns 404"])(
    "REQ-RULE-004: allows Test as a noun in %j",
    (title) => {
      expect(ruleIssues(testCase({ title }))).toEqual([]);
    },
  );

  it("REQ-RULE-004: rejects should in a title", () => {
    expect(ruleIssues(testCase({ title: "Upload Should be rejected with 401" }))).toEqual([
      'title must not contain "should"; state the outcome instead',
    ]);
  });

  it("REQ-RULE-004: allows words that only contain a filler word, such as Testid or Checkout", () => {
    expect(ruleIssues(testCase({ title: "Checkout suite shows its testid shoulders" }))).toEqual([]);
  });

  it("REQ-RULE-004: rejects a title over 100 characters", () => {
    expect(ruleIssues(testCase({ title: "A".repeat(101) }))).toEqual(["title is 101 characters; keep it to 100"]);
  });

  it("REQ-RULE-004: accepts a title of exactly 100 characters", () => {
    expect(ruleIssues(testCase({ title: "A".repeat(100) }))).toEqual([]);
  });
});

describe("confidenceBand", () => {
  it.each([
    [100, "high"],
    [90, "high"],
    [89, "medium"],
    [70, "medium"],
    [69, "low"],
    [0, "low"],
  ] as const)("REQ-RULE-005: %i is %s", (score, band) => {
    expect(confidenceBand(score)).toBe(band);
  });
});
