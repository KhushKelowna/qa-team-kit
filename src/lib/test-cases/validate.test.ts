import { describe, expect, it } from "vitest";
import { parseSpec } from "../specs/parse-spec.ts";
import { formatIssue, normalizeForQuote, validateTestCaseFiles, type TestCaseFileInput } from "./validate.ts";

const REQUIREMENTS = [
  ...parseSpec(
    `- **REQ-GEN-003:** Every interactive element has a stable \`data-testid\` attribute.`,
    "00-overview.md",
  ),
  ...parseSpec(
    `- **REQ-INGEST-001:** A CI job can upload a report with \`POST /api/runs\`. A missing or wrong token returns HTTP 401.
- **REQ-INGEST-005:** Uploads over 10 MB return HTTP 413.
- **REQ-INGEST-099:** **Withdrawn** Replaced by REQ-INGEST-005.`,
    "01-ingest.md",
  ),
  ...parseSpec(`- **REQ-SCORE-002:** A test needs at least 5 counted results.`, "02-flaky-score.md"),
];

function validCase(overrides: Record<string, unknown> = {}) {
  return {
    id: "TC-INGEST-001",
    title: "Upload with a wrong token is rejected with 401",
    traces: [{ requirement: "REQ-INGEST-001", quote: "A missing or wrong token returns HTTP 401" }],
    technique: "negative",
    level: "api",
    priority: "P1",
    risk: "high",
    steps: ["Send POST /api/runs with a wrong token"],
    expected: ["The response status is 401"],
    confidence: { score: 90, rationale: "The status code is stated exactly." },
    ...overrides,
  };
}

function file(cases: unknown[], extra: Record<string, unknown> = {}): TestCaseFileInput {
  return { path: "test-cases/ingest.yaml", data: { area: "INGEST", spec: "01-ingest.md", cases, ...extra } };
}

function messages(files: TestCaseFileInput[]): string[] {
  return validateTestCaseFiles(files, REQUIREMENTS).map((issue) => issue.message);
}

describe("validateTestCaseFiles", () => {
  it("REQ-FMT-001: accepts a valid file with no problems", () => {
    expect(validateTestCaseFiles([file([validCase()])], REQUIREMENTS)).toEqual([]);
  });

  it("REQ-FMT-001: reports schema problems with the path inside the file", () => {
    const issues = validateTestCaseFiles([file([validCase({ priority: "P9", steps: [] })])], REQUIREMENTS);
    expect(issues.map((i) => i.message)).toEqual([
      expect.stringMatching(/^cases\.0\.priority: /),
      expect.stringMatching(/^cases\.0\.steps: /),
    ]);
    expect(issues[0]).toMatchObject({ file: "test-cases/ingest.yaml", caseId: "TC-INGEST-001" });
  });

  it("REQ-FMT-001: rejects unknown fields so typos are not silently ignored", () => {
    expect(messages([file([validCase({ expectd: ["x"] })])])).toEqual([
      expect.stringMatching(/expectd/),
    ]);
  });

  it("REQ-FMT-001: rejects a file that is not an object", () => {
    expect(messages([{ path: "test-cases/x.yaml", data: null }])).toHaveLength(1);
  });

  it("REQ-FMT-001: rejects a spec file name that is not in the specs folder", () => {
    expect(messages([file([validCase()], { spec: "09-missing.md" })])).toEqual([
      "spec 09-missing.md is not a spec file in the specs folder",
    ]);
  });

  it("REQ-FMT-002: rejects a case ID whose area does not match the file", () => {
    expect(messages([file([validCase({ id: "TC-SCORE-001" })])])).toEqual([
      "case ID TC-SCORE-001 must start with TC-INGEST-",
    ]);
  });

  it.each(["TC-INGEST-1", "TC-INGEST-01", "tc-ingest-001", "TC-INGEST-001a"])(
    "REQ-FMT-002: rejects the malformed case ID %s",
    (id) => {
      expect(messages([file([validCase({ id })])])).toEqual([expect.stringMatching(/TC-<AREA>-<NNN>/)]);
    },
  );

  it("REQ-FMT-002: accepts case numbers with more than three digits", () => {
    expect(messages([file([validCase({ id: "TC-INGEST-1000" })])])).toEqual([]);
  });

  it("REQ-FMT-002: rejects a case ID used twice, across files", () => {
    const second: TestCaseFileInput = { ...file([validCase()]), path: "test-cases/ingest-more.yaml" };
    const issues = validateTestCaseFiles([file([validCase()]), second], REQUIREMENTS);
    expect(issues).toEqual([
      {
        file: "test-cases/ingest-more.yaml",
        caseId: "TC-INGEST-001",
        message: "case ID TC-INGEST-001 is already used in test-cases/ingest.yaml",
      },
    ]);
  });

  it("REQ-FMT-003: rejects a trace to a requirement that does not exist", () => {
    const traces = [{ requirement: "REQ-INGEST-404", quote: "any quote at all" }];
    expect(messages([file([validCase({ traces })])])).toEqual([
      "REQ-INGEST-404 does not exist in the specs",
    ]);
  });

  it("REQ-FMT-003: rejects a case with no traces", () => {
    expect(messages([file([validCase({ traces: [] })])])).toEqual([expect.stringMatching(/^cases\.0\.traces: /)]);
  });

  it("REQ-FMT-004: rejects a quote that is not in the requirement text", () => {
    const traces = [{ requirement: "REQ-INGEST-001", quote: "A wrong token returns HTTP 403" }];
    expect(messages([file([validCase({ traces })])])).toEqual([
      'quote "A wrong token returns HTTP 403" is not in the text of REQ-INGEST-001',
    ]);
  });

  it("REQ-FMT-004: matches quotes ignoring Markdown code marks, case and whitespace", () => {
    const traces = [{ requirement: "REQ-INGEST-001", quote: "upload a report with  POST /api/runs" }];
    expect(messages([file([validCase({ traces })])])).toEqual([]);
  });

  it("REQ-FMT-004: rejects a quote that is too short to point at a specific line", () => {
    const traces = [{ requirement: "REQ-INGEST-001", quote: "401" }];
    expect(messages([file([validCase({ traces })])])).toEqual([expect.stringMatching(/quote/)]);
  });

  it("REQ-FMT-005: rejects a trace to a withdrawn requirement", () => {
    const traces = [{ requirement: "REQ-INGEST-099", quote: "Replaced by REQ-INGEST-005" }];
    expect(messages([file([validCase({ traces })])])).toEqual(["REQ-INGEST-099 is withdrawn"]);
  });

  it.each([
    [{ score: 101, rationale: "x" }],
    [{ score: -1, rationale: "x" }],
    [{ score: 72.5, rationale: "x" }],
    [{ score: 80, rationale: "" }],
    [{ score: 80 }],
  ])("REQ-FMT-006: rejects confidence %j", (confidence) => {
    expect(messages([file([validCase({ confidence })])])).toEqual([
      expect.stringMatching(/^cases\.0\.confidence\./),
    ]);
  });

  it.each([0, 100])("REQ-FMT-006: accepts the boundary confidence %i", (score) => {
    // Flagged, because a draft below 70 breaks REQ-RULE-001, which is tested separately.
    const review = { status: "flagged" };
    expect(messages([file([validCase({ confidence: { score, rationale: "ok" }, review })])])).toEqual([]);
  });

  it("REQ-FMT-007: rejects a trace to another area", () => {
    const traces = [{ requirement: "REQ-SCORE-002", quote: "at least 5 counted results" }];
    expect(messages([file([validCase({ traces })])])).toEqual([
      "REQ-SCORE-002 belongs to area SCORE, not INGEST",
    ]);
  });

  it("REQ-FMT-007: allows a trace to a REQ-GEN requirement", () => {
    const traces = [
      { requirement: "REQ-INGEST-001", quote: "wrong token returns HTTP 401" },
      { requirement: "REQ-GEN-003", quote: "stable data-testid attribute" },
    ];
    expect(messages([file([validCase({ traces })])])).toEqual([]);
  });
});

describe("validateTestCaseFiles with rule checks", () => {
  it("REQ-RULE-001: reports rule problems against the case", () => {
    const issues = validateTestCaseFiles(
      [file([validCase({ confidence: { score: 50, rationale: "-50 guess" } })])],
      REQUIREMENTS,
    );
    expect(issues).toEqual([
      {
        file: "test-cases/ingest.yaml",
        caseId: "TC-INGEST-001",
        message: expect.stringMatching(/below 70/),
      },
    ]);
  });
});

describe("normalizeForQuote", () => {
  it("REQ-FMT-004: strips emphasis and code marks, lower-cases and collapses whitespace", () => {
    expect(normalizeForQuote("**Flaky**  is `score >= 10`\n and _more_")).toBe("flaky is score >= 10 and more");
  });
});

describe("formatIssue", () => {
  it("REQ-VAL-001: prints file, case ID and message", () => {
    expect(formatIssue({ file: "test-cases/a.yaml", caseId: "TC-A-001", message: "bad" })).toBe(
      "test-cases/a.yaml: TC-A-001: bad",
    );
  });

  it("REQ-VAL-001: leaves out the case ID for file-level problems", () => {
    expect(formatIssue({ file: "test-cases/a.yaml", message: "bad" })).toBe("test-cases/a.yaml: bad");
  });
});
