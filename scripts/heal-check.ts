/**
 * Refuses a heal that changes anything but data-testid strings in page objects (REQ-HEAL-004).
 * Reads the working tree's changes with git. Bundled into plugins/qa-team-kit/scripts/heal-check.mjs.
 *
 *   node heal-check.mjs --pages src/pages
 */
import { execFileSync } from "node:child_process";
import { parseArgs } from "node:util";
import { healDiffProblem } from "../src/lib/heal.ts";

const { values } = parseArgs({ options: { pages: { type: "string", default: "src/pages" } }, strict: true });
const git = (...args: string[]): string => execFileSync("git", args, { encoding: "utf8" });

try {
  const changed = git("status", "--porcelain", "--untracked-files=all")
    .split("\n")
    .filter(Boolean)
    .map((line) => line.slice(3));
  const problem = healDiffProblem(changed, git("diff", "HEAD", "--unified=0"), values.pages);
  if (problem) {
    console.error(problem);
    process.exitCode = 1;
  } else {
    console.log(`Heal change is limited to data-testids in: ${changed.join(", ")}`);
  }
} catch (error: unknown) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
