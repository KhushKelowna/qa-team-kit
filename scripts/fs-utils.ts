/** Shared file helpers for the bundled scripts. */
import { readdir } from "node:fs/promises";
import { join, relative, sep } from "node:path";

/** Every file under `dir` (relative to `root`, with `/` separators), skipping node_modules. Missing dir: []. */
export async function listFilesUnder(root: string, dir: string): Promise<string[]> {
  try {
    const entries = await readdir(join(root, dir), { recursive: true, withFileTypes: true });
    return entries
      .map((e) => (e.isFile() ? join(e.parentPath, e.name) : ""))
      .filter((p) => p !== "" && !p.split(sep).includes("node_modules"))
      .map((p) => relative(root, p).split(sep).join("/"))
      .sort();
  } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}
