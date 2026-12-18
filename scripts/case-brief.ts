/**
 * Prints the brief for automating one test case, or why it cannot be automated (REQ-AUTO-001 to 003).
 * Bundled into plugins/qa-team-kit/scripts/case-brief.mjs.
 *
 *   node case-brief.mjs --cases test-cases --tests tests --pages src/pages TC-BASKET-005
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { automatedCaseIds, automationProblem, parseCaseId, renderBrief } from "../src/lib/automate.ts";
import { SOURCE_FILE } from "../src/lib/guardrails.ts";
import { parseTestCaseYaml } from "../src/lib/test-cases/report.ts";
import { TestCaseFileSchema, type TestCase } from "../src/lib/test-cases/schema.ts";
import { listFilesUnder } from "./fs-utils.ts";

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    options: {
      cases: { type: "string", default: "test-cases" },
      tests: { type: "string", default: "tests" },
      pages: { type: "string", default: "src/pages" },
    },
    allowPositionals: true,
    strict: true,
  });
  const id = positionals.length === 1 ? parseCaseId(positionals[0] ?? "") : null;
  if (!id) {
    console.error("Give exactly one test case ID, like TC-LOGIN-001.");
    process.exitCode = 1;
    return;
  }

  const root = process.cwd();
  const cases: TestCase[] = [];
  for (const file of (await listFilesUnder(root, values.cases)).filter((f) => /\.ya?ml$/i.test(f))) {
    const parsed = parseTestCaseYaml(await readFile(join(root, file), "utf8"), file);
    const valid = parsed.ok ? TestCaseFileSchema.safeParse(parsed.file.data) : undefined;
    if (valid?.success) cases.push(...valid.data.cases);
    else console.error(`Skipped ${file}: it does not match the test case format. Run the validator.`);
  }

  const automated: string[] = [];
  for (const file of (await listFilesUnder(root, values.tests)).filter((f) => SOURCE_FILE.test(f))) {
    automated.push(...automatedCaseIds(await readFile(join(root, file), "utf8")));
  }

  const problem = automationProblem(id, cases, automated);
  const testCase = cases.find((c) => c.id === id);
  if (problem || !testCase) {
    console.error(problem ?? `${id} is not a test case.`);
    process.exitCode = 1;
    return;
  }
  console.log(renderBrief(testCase, { tests: values.tests, pages: values.pages }));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
