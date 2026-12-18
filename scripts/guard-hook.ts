/**
 * Claude Code PreToolUse hook (REQ-GUARD-006, 007). Bundled into
 * plugins/qa-team-kit/scripts/guard-hook.mjs. Reads the tool call on stdin and blocks a Write, Edit
 * or MultiEdit whose new text breaks a guardrail. Exit code 2 sends stderr back to Claude.
 *
 *   node guard-hook.mjs [--tests tests --pages src/pages]
 *
 * Without flags it reads the plugin options from CLAUDE_PLUGIN_OPTION_TESTS_DIR and _PAGES_DIR.
 */
import { relative } from "node:path";
import { parseArgs } from "node:util";
import { checkSource, folderArgs, formatViolations, resolveFolders } from "../src/lib/guardrails.ts";
import { editFromHookInput } from "../src/lib/hook-input.ts";

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { tests: { type: "string" }, pages: { type: "string" } },
    strict: true,
  });
  const { folders, warnings } = resolveFolders(folderArgs(values, process.env));
  for (const warning of warnings) console.error(warning);
  const edit = editFromHookInput(JSON.parse(await readStdin()) as unknown);
  if (!edit) return;

  const path = relative(process.env.CLAUDE_PROJECT_DIR ?? process.cwd(), edit.filePath);
  const violations = checkSource(edit.text, path, folders);
  if (violations.length === 0) return;
  console.error(
    "Blocked by the qa-team-kit test guardrails. Line numbers are within the new text.\n" +
      formatViolations(path, violations),
  );
  process.exit(2);
}

main().catch((error: unknown) => {
  // Exit 1 shows the error without blocking, so a broken hook cannot lock Claude out of every file.
  console.error(`qa-team-kit guard hook failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
});
