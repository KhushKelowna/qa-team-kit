import { parse as parseYaml } from "yaml";
import { z } from "zod";

/** Repo files by path relative to the repo root, with `/` separators. */
export type RepoFiles = Record<string, string>;

export interface Problem {
  rule: string;
  file: string;
  message: string;
}

export interface PluginInventory {
  name: string;
  version: string;
  skills: string[];
  agents: string[];
}

export interface CheckResult {
  problems: Problem[];
  plugins: PluginInventory[];
}

export const MARKETPLACE_FILE = ".claude-plugin/marketplace.json";

/** Apps under test that plugin files must not name (REQ-PLUG-006). Compared case-insensitively. */
export const KNOWN_APPS = ["flaky-test-radar", "flaky test radar", "flaky_test_radar"];

const ABSOLUTE_PATH = /(?:^|[\s"'`(=[])(\/(?:home|Users|root|tmp|opt|var|etc|mnt)\/\S*|[A-Za-z]:\\\S*)/;
const USER_CONFIG_REF = /\$\{user_config\.([A-Za-z_][A-Za-z0-9_]*)\}/g;
const SEMVER = /^\d+\.\d+\.\d+$/;

const marketplaceSchema = z.object({
  name: z.string().min(1),
  owner: z.object({ name: z.string().min(1) }),
  plugins: z.array(
    z.looseObject({
      name: z.string().min(1),
      source: z.unknown(),
      version: z.unknown().optional(),
    }),
  ),
});

const pluginSchema = z.looseObject({
  name: z.string().min(1),
  version: z.unknown().optional(),
  description: z.unknown().optional(),
  author: z.unknown().optional(),
  repository: z.unknown().optional(),
  license: z.unknown().optional(),
  userConfig: z.record(z.string(), z.unknown()).optional(),
});

const frontMatterSchema = z.looseObject({
  name: z.unknown().optional(),
  description: z.unknown().optional(),
});

function parseJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

function zodMessage(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`).join("; ");
}

function readFrontMatter(text: string): z.infer<typeof frontMatterSchema> | undefined {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(text);
  if (!match) return undefined;
  try {
    const parsed = frontMatterSchema.safeParse(parseYaml(match[1] ?? ""));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function checkComponent(
  file: string,
  text: string,
  expectedName: string,
  kind: "skill" | "agent",
  problems: Problem[],
): void {
  const front = readFrontMatter(text);
  if (!front) {
    problems.push({ rule: "REQ-PLUG-005", file, message: `${kind} has no YAML front matter` });
    return;
  }
  if (front.name !== expectedName) {
    problems.push({
      rule: "REQ-PLUG-005",
      file,
      message: `${kind} name ${JSON.stringify(front.name)} must be "${expectedName}"`,
    });
  }
  if (!isNonEmptyString(front.description)) {
    problems.push({ rule: "REQ-PLUG-005", file, message: `${kind} has no description` });
  } else if (front.description.length > 1024) {
    problems.push({
      rule: "REQ-PLUG-005",
      file,
      message: `${kind} description is ${front.description.length} characters (max 1024)`,
    });
  }
}

function checkPluginFiles(
  pluginDir: string,
  files: RepoFiles,
  declaredOptions: Set<string>,
  problems: Problem[],
): { skills: string[]; agents: string[] } {
  const skills: string[] = [];
  const agents: string[] = [];
  const prefix = `${pluginDir}/`;
  for (const file of Object.keys(files).sort()) {
    if (!file.startsWith(prefix)) continue;
    const rel = file.slice(prefix.length);
    const text = files[file] ?? "";

    const skillMatch = /^skills\/([^/]+)\/SKILL\.md$/.exec(rel);
    if (skillMatch?.[1]) {
      skills.push(skillMatch[1]);
      checkComponent(file, text, skillMatch[1], "skill", problems);
    }
    const agentMatch = /^agents\/([^/]+)\.md$/.exec(rel);
    if (agentMatch?.[1]) {
      agents.push(agentMatch[1]);
      checkComponent(file, text, agentMatch[1], "agent", problems);
    }

    const lower = text.toLowerCase();
    const app = KNOWN_APPS.find((name) => lower.includes(name));
    if (app) {
      problems.push({ rule: "REQ-PLUG-006", file, message: `names a specific app under test ("${app}")` });
    }
    const absolute = ABSOLUTE_PATH.exec(text);
    if (absolute?.[1]) {
      problems.push({ rule: "REQ-PLUG-006", file, message: `contains an absolute path (${absolute[1]})` });
    }

    const reported = new Set<string>();
    for (const ref of text.matchAll(USER_CONFIG_REF)) {
      const key = ref[1] ?? "";
      if (declaredOptions.has(key) || reported.has(key)) continue;
      reported.add(key);
      problems.push({
        rule: "REQ-CFG-003",
        file,
        message: `uses \${user_config.${key}}, but plugin.json declares no option "${key}"`,
      });
    }
  }
  return { skills, agents };
}

/** Checks the marketplace and its plugins (REQ-PLUG-001, 003 to 006, REQ-CFG-003). Pure. */
export function checkRepo(files: RepoFiles): CheckResult {
  const problems: Problem[] = [];
  const plugins: PluginInventory[] = [];

  const marketplaceText = files[MARKETPLACE_FILE];
  if (marketplaceText === undefined) {
    return { problems: [{ rule: "REQ-PLUG-001", file: MARKETPLACE_FILE, message: "file is missing" }], plugins };
  }
  const json = parseJson(marketplaceText);
  if (!json.ok) {
    return { problems: [{ rule: "REQ-PLUG-001", file: MARKETPLACE_FILE, message: `invalid JSON: ${json.error}` }], plugins };
  }
  const marketplace = marketplaceSchema.safeParse(json.value);
  if (!marketplace.success) {
    return {
      problems: [{ rule: "REQ-PLUG-001", file: MARKETPLACE_FILE, message: zodMessage(marketplace.error) }],
      plugins,
    };
  }

  for (const entry of marketplace.data.plugins) {
    const expectedSource = `./plugins/${entry.name}`;
    if (entry.source !== expectedSource) {
      problems.push({
        rule: "REQ-PLUG-003",
        file: MARKETPLACE_FILE,
        message: `plugin "${entry.name}" has source ${JSON.stringify(entry.source)}; expected "${expectedSource}"`,
      });
      continue;
    }
    if (entry.version !== undefined) {
      problems.push({
        rule: "REQ-PLUG-003",
        file: MARKETPLACE_FILE,
        message: `plugin "${entry.name}" sets a version; keep it in plugin.json only`,
      });
    }

    const pluginDir = expectedSource.slice(2);
    const manifestFile = `${pluginDir}/.claude-plugin/plugin.json`;
    const manifestText = files[manifestFile];
    if (manifestText === undefined) {
      problems.push({ rule: "REQ-PLUG-003", file: manifestFile, message: `plugin "${entry.name}" has no plugin.json` });
      continue;
    }
    const manifestJson = parseJson(manifestText);
    if (!manifestJson.ok) {
      problems.push({ rule: "REQ-PLUG-004", file: manifestFile, message: `invalid JSON: ${manifestJson.error}` });
      continue;
    }
    const manifest = pluginSchema.safeParse(manifestJson.value);
    if (!manifest.success) {
      problems.push({ rule: "REQ-PLUG-004", file: manifestFile, message: zodMessage(manifest.error) });
      continue;
    }
    const plugin = manifest.data;
    if (plugin.name !== entry.name) {
      problems.push({
        rule: "REQ-PLUG-003",
        file: manifestFile,
        message: `name "${plugin.name}" differs from the marketplace entry "${entry.name}"`,
      });
    }
    if (typeof plugin.version !== "string" || !SEMVER.test(plugin.version)) {
      problems.push({
        rule: "REQ-PLUG-004",
        file: manifestFile,
        message: `version ${JSON.stringify(plugin.version)} is not MAJOR.MINOR.PATCH`,
      });
    }
    for (const field of ["description", "repository", "license"] as const) {
      if (!isNonEmptyString(plugin[field])) {
        problems.push({ rule: "REQ-PLUG-004", file: manifestFile, message: `${field} is missing` });
      }
    }
    const author = z.object({ name: z.string().min(1) }).safeParse(plugin.author);
    if (!author.success) {
      problems.push({ rule: "REQ-PLUG-004", file: manifestFile, message: "author.name is missing" });
    }

    const declared = new Set(Object.keys(plugin.userConfig ?? {}));
    const { skills, agents } = checkPluginFiles(pluginDir, files, declared, problems);
    plugins.push({
      name: entry.name,
      version: typeof plugin.version === "string" ? plugin.version : "",
      skills,
      agents,
    });
  }

  return { problems, plugins };
}
