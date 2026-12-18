import { describe, expect, it } from "vitest";
import { parseTestCaseYaml, summarize } from "./report.ts";

describe("parseTestCaseYaml", () => {
  it("REQ-FMT-001: parses YAML into data", () => {
    expect(parseTestCaseYaml("area: INGEST\ncases: []\n", "test-cases/a.yaml")).toEqual({
      ok: true,
      file: { path: "test-cases/a.yaml", data: { area: "INGEST", cases: [] } },
    });
  });

  it("REQ-FMT-001: reports a YAML syntax error with its line", () => {
    const result = parseTestCaseYaml("area: INGEST\ncases: [\n", "test-cases/a.yaml");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.issue.file).toBe("test-cases/a.yaml");
      expect(result.issue.message).toMatch(/^invalid YAML.*line \d+/s);
    }
  });
});

describe("summarize", () => {
  it("REQ-VAL-002: counts files, cases and problems", () => {
    expect(summarize({ files: 2, cases: 14, problems: 0 })).toBe("Checked 2 files and 14 cases: no problems.");
  });

  it("REQ-VAL-002: uses singular words for one", () => {
    expect(summarize({ files: 1, cases: 1, problems: 1 })).toBe("Checked 1 file and 1 case: 1 problem.");
  });

  it("REQ-VAL-002: reports several problems", () => {
    expect(summarize({ files: 0, cases: 0, problems: 3 })).toBe("Checked 0 files and 0 cases: 3 problems.");
  });
});
