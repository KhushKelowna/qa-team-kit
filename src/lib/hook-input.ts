/** Reads a Claude Code PreToolUse hook payload (REQ-GUARD-007). Pure. */
import { z } from "zod";

const hookInput = z.object({
  tool_input: z.object({
    file_path: z.string().min(1),
    content: z.string().optional(),
    new_string: z.string().optional(),
    edits: z.array(z.object({ new_string: z.string() })).optional(),
  }),
});

/** REQ-GUARD-007: the file and new text of a Write, Edit or MultiEdit, or undefined for anything else. */
export function editFromHookInput(input: unknown): { filePath: string; text: string } | undefined {
  const parsed = hookInput.safeParse(input);
  if (!parsed.success) return undefined;
  const { file_path: filePath, content, new_string: newString, edits } = parsed.data.tool_input;
  const parts = [content, newString, ...(edits ?? []).map((e) => e.new_string)].filter(
    (part): part is string => part !== undefined,
  );
  return parts.length === 0 ? undefined : { filePath, text: parts.join("\n") };
}
