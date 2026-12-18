// REQ-PLUG-007: checks the marketplace and its plugins, and lists what each plugin provides.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { checkRepo, type RepoFiles } from "../src/lib/plugin-check.ts";

const root = process.cwd();
const TEXT = /\.(md|json|ts|js|mjs|sh|ya?ml|txt)$/;

function collect(dir: string, files: RepoFiles): void {
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name !== "node_modules") collect(path, files);
    } else if (TEXT.test(name)) {
      files[relative(root, path).split(sep).join("/")] = readFileSync(path, "utf8");
    }
  }
}

const files: RepoFiles = {};
collect(join(root, ".claude-plugin"), files);
collect(join(root, "plugins"), files);

const { problems, plugins } = checkRepo(files);
if (problems.length > 0) {
  for (const p of problems) console.error(`${p.rule} ${p.file}: ${p.message}`);
  console.error(`\n${problems.length} problem(s) found.`);
  process.exit(1);
}
for (const p of plugins) {
  console.log(`${p.name} ${p.version}`);
  console.log(`  skills: ${p.skills.join(", ") || "(none)"}`);
  console.log(`  agents: ${p.agents.join(", ") || "(none)"}`);
}
console.log("Plugin check passed.");
