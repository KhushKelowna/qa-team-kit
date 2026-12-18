/**
 * Writes every visible element with a data-testid on the given pages, read-only (REQ-HEAL-003).
 * Uses the project's own Playwright, so the plugin needs no browser of its own.
 * Bundled into plugins/qa-team-kit/scripts/testid-snapshot.mjs.
 *
 *   node testid-snapshot.mjs --base-url http://localhost:3000 --path / --path /basket --out testids.json
 */
import { writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";

interface Page {
  goto(url: string, options: { waitUntil: "networkidle" }): Promise<unknown>;
  evaluate<T>(fn: () => T): Promise<T>;
}
interface Browser {
  newPage(options: { baseURL: string }): Promise<Page>;
  close(): Promise<void>;
}
interface Chromium {
  launch(options: object): Promise<Browser>;
}

function isChromium(value: unknown): value is Chromium {
  return typeof value === "object" && value !== null && typeof (value as { launch?: unknown }).launch === "function";
}

function loadChromium(): Chromium {
  const require = createRequire(join(process.cwd(), "package.json"));
  for (const name of ["playwright", "@playwright/test"]) {
    let mod: unknown;
    try {
      mod = require(name);
    } catch {
      continue;
    }
    // Checked by hand, not with zod: parsing would wrap launch() and lose its `this`.
    const chromium: unknown = typeof mod === "object" && mod !== null ? (mod as { chromium?: unknown }).chromium : undefined;
    if (isChromium(chromium)) return chromium;
  }
  throw new Error("Playwright is not installed in this project. Install playwright or @playwright/test first.");
}

const elementSchema = z.array(z.object({ testId: z.string(), tag: z.string(), text: z.string() }));

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      "base-url": { type: "string" },
      path: { type: "string", multiple: true, default: ["/"] },
      out: { type: "string", default: "testids.json" },
    },
    strict: true,
  });
  const baseURL = values["base-url"];
  if (!baseURL || !/^https?:\/\//.test(baseURL)) {
    console.error("Give the app's address with --base-url, like http://localhost:3000.");
    process.exitCode = 1;
    return;
  }

  const browser = await loadChromium().launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const snapshot: { page: string; testId: string; tag: string; text: string }[] = [];
  try {
    const page = await browser.newPage({ baseURL });
    for (const path of values.path) {
      // Pages are opened by URL, not through page objects, because those locators may be the broken ones.
      await page.goto(path, { waitUntil: "networkidle" });
      const elements = elementSchema.parse(
        await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("[data-testid]")]
            .filter((el) => el.offsetParent !== null || el.tagName === "BODY")
            .map((el) => ({
              testId: el.getAttribute("data-testid") ?? "",
              tag: el.tagName.toLowerCase(),
              text: (el.innerText || "").replace(/\s+/g, " ").trim().slice(0, 80),
            })),
        ),
      );
      snapshot.push(...elements.map((e) => ({ page: path, ...e })));
    }
  } finally {
    await browser.close();
  }
  await writeFile(values.out, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`${snapshot.length} elements with a data-testid on ${values.path.length} page(s) written to ${values.out}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
