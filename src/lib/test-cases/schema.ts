import { z } from "zod";

/** Collapses a string for quote matching (REQ-FMT-004). */
export function normalizeForQuote(text: string): string {
  return text
    .replace(/\*\*|__|[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export const MIN_QUOTE_WORDS = 3;

const nonEmpty = z.string().trim().min(1, "must not be empty");

export const TECHNIQUES = [
  "happy-path",
  "equivalence-partitioning",
  "boundary-value",
  "decision-table",
  "state-transition",
  "negative",
  "error-guessing",
] as const;

export const LEVELS = ["unit", "api", "ui", "mobile", "e2e"] as const;
export const PRIORITIES = ["P1", "P2", "P3"] as const;
export const RISKS = ["high", "medium", "low"] as const;
export const REVIEW_STATUSES = ["draft", "approved", "flagged", "rejected"] as const;

export const TraceSchema = z.strictObject({
  requirement: z.string().regex(/^REQ-[A-Z][A-Z0-9-]*-\d+$/, "must be a requirement ID such as REQ-INGEST-001"),
  quote: nonEmpty.refine(
    (quote) => normalizeForQuote(quote).split(" ").length >= MIN_QUOTE_WORDS,
    `quote must be at least ${MIN_QUOTE_WORDS} words so it points at a specific line`,
  ),
});

export const TestCaseSchema = z.strictObject({
  id: z.string().regex(/^TC-[A-Z][A-Z0-9-]*-\d{3,}$/, "case ID must look like TC-<AREA>-<NNN>"),
  title: nonEmpty,
  traces: z.array(TraceSchema).min(1, "a case must trace at least one requirement"),
  technique: z.enum(TECHNIQUES),
  level: z.enum(LEVELS),
  priority: z.enum(PRIORITIES),
  risk: z.enum(RISKS),
  preconditions: z.array(nonEmpty).optional(),
  steps: z.array(nonEmpty).min(1, "a case needs at least one step"),
  expected: z.array(nonEmpty).min(1, "a case needs at least one expected result"),
  testData: z.record(z.string(), z.unknown()).optional(),
  assumptions: z.array(nonEmpty).optional(),
  confidence: z.strictObject({
    score: z.number().int("score must be a whole number").min(0).max(100),
    rationale: nonEmpty,
  }),
  review: z
    .strictObject({
      status: z.enum(REVIEW_STATUSES),
      notes: z.string().optional(),
    })
    .default({ status: "draft" }),
});

export const TestCaseFileSchema = z.strictObject({
  area: z.string().regex(/^[A-Z][A-Z0-9-]*$/, "area must be upper case, e.g. INGEST"),
  spec: z.string().regex(/^[\w.-]+\.md$/, "spec must be a spec file name such as 01-ingest.md"),
  cases: z.array(TestCaseSchema),
});

export type TestCase = z.infer<typeof TestCaseSchema>;
export type TestCaseFile = z.infer<typeof TestCaseFileSchema>;
