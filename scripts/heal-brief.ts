/**
 * Finds locators that broke and prints the heal brief (REQ-HEAL-001, 002).
 * Bundled into plugins/qa-team-kit/scripts/heal-brief.mjs.
 *
 *   node heal-brief.mjs --report results.json --snapshot testids.json --pages src/pages
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { z } from "zod";
import { brokenLocators, renderHealBrief } from "../src/lib/heal.ts";

const snapshotSchema = z.array(z.object({ page: z.string(), testId: z.string(), tag: z.string(), text: z.string() }));

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      report: { type: "string" },
      snapshot: { type: "string" },
      pages: { type: "string", default: "src/pages" },
    },
    strict: true,
  });
  if (!values.report || !values.snapshot) {
    console.error("Usage: heal-brief.mjs --report <playwright json> --snapshot <testids json> [--pages <dir>]");
    process.exitCode = 1;
    return;
  }
  const report: unknown = JSON.parse(await readFile(values.report, "utf8"));
  const snapshot = snapshotSchema.parse(JSON.parse(await readFile(values.snapshot, "utf8")));
  const broken = brokenLocators(report, snapshot);
  if (broken.length === 0) {
    console.log("No failure was caused by a missing data-testid, so there is nothing to heal.");
    return;
  }
  console.log(renderHealBrief(broken, snapshot, { snapshotFile: values.snapshot, pagesDir: values.pages }));
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
