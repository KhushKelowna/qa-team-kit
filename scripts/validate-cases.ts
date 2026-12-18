/**
 * Checks every test case file against the specs (REQ-VAL-001 to 003). Bundled into
 * plugins/qa-team-kit/scripts/validate-cases.mjs by `npm run build`, so it runs with plain node:
 *
 *   node validate-cases.mjs --specs specs --cases test-cases
 */
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { findDuplicateIds, isSpecFile, parseSpec, type Requirement } from "../src/lib/specs/parse-spec.ts";
import { parseTestCaseYaml, summarize } from "../src/lib/test-cases/report.ts";
import { formatIssue, validateTestCaseFiles, type Issue, type TestCaseFileInput } from "../src/lib/test-cases/validate.ts";

async function listFiles(dir: string, keep: (name: string) => boolean): Promise<string[] | undefined> {
  try {
    return (await readdir(dir, { withFileTypes: true }))
      .filter((entry) => entry.isFile() && keep(entry.name))
      .map((entry) => entry.name)
      .sort();
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

function countCases(file: TestCaseFileInput): number {
  const data = file.data as { cases?: unknown } | null;
  return Array.isArray(data?.cases) ? data.cases.length : 0;
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      specs: { type: "string", default: "specs" },
      cases: { type: "string", default: "test-cases" },
    },
    strict: true,
  });
  const cwd = process.cwd();
  const specsDir = resolve(cwd, values.specs);
  const casesDir = resolve(cwd, values.cases);

  const specNames = await listFiles(specsDir, isSpecFile);
  if (!specNames) {
    console.error(`Specs folder not found: ${values.specs}`);
    process.exitCode = 1;
    return;
  }
  const requirements: Requirement[] = [];
  for (const name of specNames) {
    requirements.push(...parseSpec(await readFile(join(specsDir, name), "utf8"), name));
  }

  const caseNames = (await listFiles(casesDir, (name) => /\.ya?ml$/i.test(name))) ?? [];
  const files: TestCaseFileInput[] = [];
  const issues: Issue[] = findDuplicateIds(requirements).map((message) => ({ file: values.specs, message }));
  for (const name of caseNames) {
    const path = join(casesDir, name);
    const result = parseTestCaseYaml(await readFile(path, "utf8"), relative(cwd, path));
    if (result.ok) files.push(result.file);
    else issues.push(result.issue);
  }
  issues.push(...validateTestCaseFiles(files, requirements));

  for (const issue of issues) console.error(formatIssue(issue));
  const cases = files.reduce((sum, file) => sum + countCases(file), 0);
  console.log(
    `${requirements.length} requirements in ${specNames.length} spec files. ` +
      summarize({ files: caseNames.length, cases, problems: issues.length }),
  );
  process.exitCode = issues.length > 0 ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
