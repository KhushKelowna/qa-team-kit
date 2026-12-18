import { describe, expect, it } from "vitest";
import { editFromHookInput } from "./hook-input.ts";

describe("hook input", () => {
  it("REQ-GUARD-007: reads the new text of a Write", () => {
    expect(editFromHookInput({ tool_name: "Write", tool_input: { file_path: "/p/tests/a.ts", content: "x" } })).toEqual({
      filePath: "/p/tests/a.ts",
      text: "x",
    });
  });

  it("REQ-GUARD-007: reads the new text of an Edit and every edit of a MultiEdit", () => {
    expect(editFromHookInput({ tool_name: "Edit", tool_input: { file_path: "a.ts", old_string: "o", new_string: "n" } })).toEqual({
      filePath: "a.ts",
      text: "n",
    });
    expect(
      editFromHookInput({
        tool_name: "MultiEdit",
        tool_input: { file_path: "a.ts", edits: [{ old_string: "1", new_string: "one" }, { old_string: "2", new_string: "two" }] },
      }),
    ).toEqual({ filePath: "a.ts", text: "one\ntwo" });
  });

  it("REQ-GUARD-007: ignores input that is not a file edit", () => {
    expect(editFromHookInput({ tool_name: "Bash", tool_input: { command: "ls" } })).toBeUndefined();
    expect(editFromHookInput("not an object")).toBeUndefined();
    expect(editFromHookInput({ tool_name: "Write", tool_input: { file_path: "a.ts" } })).toBeUndefined();
  });
});
