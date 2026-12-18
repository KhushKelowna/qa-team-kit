/**
 * Checks every guarded file in the project (REQ-GUARD-008). Bundled into
 * plugins/qa-team-kit/scripts/guard.mjs so CI can run it with plain node.
 *
 *   node guard.mjs --tests tests --pages src/pages
 */
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { parseArgs } from "node:util";
import { checkSource, formatViolations, isGuardedPath, type GuardFolders } from "../src/lib/guardrails.ts";

async function listFiles(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { recursive: true, withFileTypes: true });
    return entries
      .filter((e) => e.isFile() && !join(e.parentPath, e.name).split(sep).includes("node_modules"))
      .map((e) => join(e.parentPath, e.name));
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { tests: { type: "string", default: "tests" }, pages: { type: "string", default: "src/pages" } },
    strict: true,
  });
  const folders: GuardFolders = { tests: values.tests, pages: values.pages };
  const root = process.cwd();
  const paths = [...(await listFiles(join(root, folders.tests))), ...(await listFiles(join(root, folders.pages)))];
  const files = [...new Set(paths.map((p) => relative(root, p).split(sep).join("/")))]
    .filter((p) => isGuardedPath(p, folders))
    .sort();

  let count = 0;
  for (const file of files) {
    const violations = checkSource(await readFile(join(root, file), "utf8"), file, folders);
    if (violations.length > 0) console.error(formatViolations(file, violations));
    count += violations.length;
  }
  if (count > 0) {
    console.error(`\n${count} guardrail violation(s) in ${files.length} files.`);
    process.exitCode = 1;
    return;
  }
  console.log(`Guardrails pass for ${files.length} files in ${folders.tests}/ and ${folders.pages}/.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
