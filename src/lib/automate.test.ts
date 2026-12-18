import { describe, expect, it } from "vitest";
import { automatedCaseIds, automationProblem, parseCaseId, renderBrief } from "./automate.ts";
import type { TestCase } from "./test-cases/schema.ts";

const testCase = (overrides: Partial<TestCase> = {}): TestCase => ({
  id: "TC-BASKET-005",
  title: "Quantity 11 is rejected with the quantity message",
  traces: [{ requirement: "REQ-BASKET-002", quote: "A quantity outside that range is rejected" }],
  technique: "boundary-value",
  level: "api",
  priority: "P1",
  risk: "high",
  steps: ["Set the quantity of the `testData.product` line to `testData.quantity`"],
  expected: ["The change is rejected"],
  testData: { product: "mug", quantity: 11 },
  confidence: { score: 100, rationale: "Stated exactly." },
  review: { status: "approved" },
  ...overrides,
});

describe("parseCaseId", () => {
  it("REQ-AUTO-001: accepts one case ID, in any case and with spaces around it", () => {
    expect(parseCaseId("TC-BASKET-005")).toBe("TC-BASKET-005");
    expect(parseCaseId("  tc-basket-005 ")).toBe("TC-BASKET-005");
    expect(parseCaseId("TC-MULTI-PART-0012")).toBe("TC-MULTI-PART-0012");
  });

  it("REQ-AUTO-001: drops one trailing full stop or comma", () => {
    expect(parseCaseId("TC-BASKET-005.")).toBe("TC-BASKET-005");
    expect(parseCaseId("TC-BASKET-005,")).toBe("TC-BASKET-005");
    expect(parseCaseId("TC-BASKET-005..")).toBeNull();
  });

  it("REQ-AUTO-001: refuses anything that is not exactly one case ID", () => {
    for (const arg of ["", "TC-BASKET-5", "TC-BASKET-005 TC-BASKET-006", "REQ-BASKET-002", "TC-BASKET-005; rm -rf"]) {
      expect(parseCaseId(arg)).toBeNull();
    }
  });
});

describe("automatedCaseIds", () => {
  it("REQ-AUTO-002: finds case IDs that start a test title", () => {
    const source = [
      'test("TC-BASKET-001: Adding a product", async () => {});',
      "test.describe('Basket', () => {",
      "  test(`TC-BASKET-006: Adding twice`, { tag: ['@P1'] }, async () => {});",
      "});",
      '// Similar to TC-BASKET-009, which is not automated yet.',
      'it("TC-LOGIN-002: Wrong password", () => {});',
    ].join("\n");
    expect(automatedCaseIds(source)).toEqual(["TC-BASKET-001", "TC-BASKET-006", "TC-LOGIN-002"]);
  });
});

describe("automationProblem", () => {
  const cases = [testCase(), testCase({ id: "TC-BASKET-020", level: "unit" }), testCase({ id: "TC-BASKET-021", level: "mobile" })];

  it("REQ-AUTO-002: accepts a case that is not automated yet", () => {
    expect(automationProblem("TC-BASKET-005", cases, [])).toBeNull();
  });

  it("REQ-AUTO-002: refuses an unknown case", () => {
    expect(automationProblem("TC-BASKET-999", cases, [])).toMatch(/not a test case/);
  });

  it("REQ-AUTO-002: refuses a case that is already automated", () => {
    expect(automationProblem("TC-BASKET-005", cases, ["TC-BASKET-005"])).toMatch(/already automated/);
  });

  it("REQ-AUTO-002: refuses unit and mobile cases", () => {
    expect(automationProblem("TC-BASKET-020", cases, [])).toMatch(/level unit/);
    expect(automationProblem("TC-BASKET-021", cases, [])).toMatch(/level mobile/);
  });

  it("REQ-AUTO-002: refuses a rejected case", () => {
    expect(automationProblem("TC-BASKET-005", [testCase({ review: { status: "rejected" } })], [])).toMatch(/rejected/);
  });
});

describe("renderBrief", () => {
  it("REQ-AUTO-003: includes the case as YAML, the exact title, the tag and the folders", () => {
    const brief = renderBrief(testCase(), { tests: "e2e", pages: "e2e/pages" });
    expect(brief).toContain("id: TC-BASKET-005");
    expect(brief).toContain('"TC-BASKET-005: Quantity 11 is rejected with the quantity message"');
    expect(brief).toContain('tag: ["@P1"]');
    expect(brief).toContain("`e2e/`");
    expect(brief).toContain("`e2e/pages/`");
  });

  it("REQ-AUTO-004: says never to change what the case expects", () => {
    expect(renderBrief(testCase(), { tests: "tests", pages: "src/pages" })).toMatch(/never change what it expects/i);
  });

  it("REQ-AUTO-003: warns when the case is still flagged for review", () => {
    expect(renderBrief(testCase({ review: { status: "flagged", notes: "Which total?" } }), { tests: "t", pages: "p" })).toContain(
      "flagged",
    );
  });
});
