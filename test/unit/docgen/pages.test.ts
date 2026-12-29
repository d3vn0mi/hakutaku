// The pages of the docs, on the tiny store's facts: what each page lists, in which order, and
// what it says when the map holds nothing for a section.
import { describe, expect, it } from "vitest";
import { NO_EXPLANATIONS } from "../../../src/docgen/explain.js";
import { type Facts, gatherFacts } from "../../../src/docgen/facts.js";
import { slotsFor } from "../../../src/docgen/index.js";
import {
  dataFlowsPage,
  entryPointsPage,
  limitsPage,
  qualityPage,
} from "../../../src/docgen/pages/architecture.js";
import { componentPages as pagesWithSlots } from "../../../src/docgen/pages/technical.js";
import { usagePage } from "../../../src/docgen/pages/usage.js";
import type { StoreContent } from "../../../src/store/index.js";
import { type FixedHostOptions, fixedHost } from "../../helpers/fixed-host.js";
import { emptyContent, miniStore } from "../../helpers/mini-store.js";
import { type TinyOptions, tinyContent } from "../../helpers/tiny.js";

const factsOf = (
  content: StoreContent,
  repo = "tiny",
  hostOpts: FixedHostOptions = {},
): Facts => {
  const host = fixedHost({ [repo]: miniStore(content) }, hostOpts);
  const out = gatherFacts(host, repo, (err) => {
    throw err;
  });
  if (!out.ok) throw new Error(out.error.message);
  return out.facts;
};
const tiny = (opts?: TinyOptions) => factsOf(tinyContent(opts));
const componentPages = (facts: Facts) =>
  pagesWithSlots(facts, slotsFor(facts, NO_EXPLANATIONS));

// Text with its Markdown escapes taken out, as a reader sees it.
const plain = (s: string): string => s.replace(/\\([!-/:-@[-`{-~])/g, "$1");

// The lines of a body between a "## " heading and the next one.
const section = (body: string, heading: string): string => {
  const start = body.indexOf(`\n## ${heading}\n`);
  if (start < 0) throw new Error(`no section ${heading}`);
  const next = body.indexOf("\n## ", start + 1);
  return body.slice(start, next < 0 ? undefined : next);
};

describe("entry-points.md", () => {
  it("lists each entry point with its kind and the manifest line that launches it", () => {
    const page = entryPointsPage(tiny());
    expect(page.path).toBe("architecture/entry-points.md");
    expect(page.body.startsWith("# Entry points\n")).toBe(true);
    expect(page.body).toContain(
      "| `app/main.ts` | `bin` | command installed by the package | `package.json` line 3 |",
    );
    expect(page.body).toContain(
      "| `scripts/sync-` | `executable` | executable file with a shebang | `scripts/sync-` line 1 |",
    );
    // dev scripts are not entry points
    expect(page.body).not.toContain("dev-script");
    expect(page.body).toContain("2 entry points");
  });

  it("says when the map found none", () => {
    const page = entryPointsPage({ ...tiny(), entryPoints: [] });
    expect(page.body).toContain("The map found no entry point.");
    expect(page.body).not.toContain("| ---");
  });
});

describe("quality.md", () => {
  it("lists each cycle with the chain of imports that closes it", () => {
    const body = qualityPage(tiny()).body;
    const cycles = section(body, "Import cycles");
    expect(cycles).toContain("`lib/consts.ts`, `lib/units.ts`");
    expect(cycles).toContain(
      "1. `lib/consts.ts` imports `lib/units.ts` at its line 1",
    );
    expect(cycles).toContain(
      "2. `lib/units.ts` imports `lib/consts.ts` at its line 1",
    );
  });

  it("lists each broken rule with its severity and chain", () => {
    const body = qualityPage(tiny()).body;
    const rules = section(body, "Broken rules");
    expect(rules).toContain("`lib-not-app`");
    expect(rules).toContain("error");
    expect(rules).toContain(
      "1. `lib/loader.ts` imports `app/main.ts` at its line 1",
    );
  });

  it("lists hotspots from the mark up, with their score and commits", () => {
    const body = qualityPage(tiny()).body;
    const hot = section(body, "Hotspots");
    expect(hot).toContain("| `lib/orbit.ts` | 1 | 5 |");
  });

  it("orders the sections cycles, broken rules, hotspots", () => {
    const body = qualityPage(tiny()).body;
    const at = (h: string) => body.indexOf(`\n## ${h}\n`);
    expect(at("Import cycles")).toBeGreaterThan(0);
    expect(at("Broken rules")).toBeGreaterThan(at("Import cycles"));
    expect(at("Hotspots")).toBeGreaterThan(at("Broken rules"));
  });

  it("says no rules file was read when the build had none", () => {
    const body = qualityPage(factsOf(emptyContent("e"), "e")).body;
    expect(section(body, "Import cycles")).toContain(
      "The map holds no import cycle.",
    );
    expect(section(body, "Broken rules")).toContain(
      "The build read no rules file, so no rule was checked.",
    );
    expect(section(body, "Hotspots")).toContain(
      "No production file scores 0.35 or more.",
    );
  });

  it("says no rule is broken when a rules file was read", () => {
    const content = emptyContent("e");
    const [meta] = content.meta;
    if (meta === undefined) throw new Error("no meta");
    content.meta = [{ ...meta, rules_hash: "a".repeat(64) }];
    const body = qualityPage(factsOf(content, "e")).body;
    expect(section(body, "Broken rules")).toContain(
      "No import breaks a rule of the rules file.",
    );
  });
});

describe("limits.md", () => {
  it("gives each language its compiler tier and its blind spots", () => {
    const body = plain(limitsPage(tiny({ tiers: {} })).body);
    const ts = section(body, "TypeScript");
    expect(ts).toContain(
      "no compiler ran for TypeScript in this build (scip-typescript fell back), so no site is bound",
    );
    expect(ts).not.toContain("A compiler ran");
    const shell = section(body, "shell");
    expect(shell).toContain("hakutaku has no compiler tier for shell.");
    expect(shell).toContain(
      "shell callers are name matches in the file and the files that source it",
    );
  });

  it("writes a link-shaped path of a blind spot as code, which GFM cannot make a link of", () => {
    const body = limitsPage(
      tiny({
        coverage: {
          shadowedPython: [
            {
              path: "admin@evil.example/json.py",
              name: "json",
              by: "root",
              heldBy: "www.evil.example/json.py",
            },
          ],
        },
      }),
    ).body;
    const line = body.split("\n").find((l) => l.includes("evil")) ?? "";
    expect(line).toContain("`admin@evil.example/json.py`");
    expect(line).toContain("`www.evil.example/json.py)`");
    // outside code, nothing link-shaped is left once the escapes are read
    expect(plain(line.replace(/`[^`]*`/g, " "))).not.toMatch(
      /www\.|@evil|:\/\//,
    );
  });

  it("says when the compiler ran", () => {
    const body = limitsPage(
      tiny({ tiers: { "scip-typescript": "ran", "scip-python": "ran" } }),
    ).body;
    expect(section(body, "TypeScript")).toContain(
      "A compiler ran for TypeScript in this build.",
    );
  });

  it("puts a line more than one language carries once, across the map", () => {
    const raw = limitsPage(
      tiny({
        coverage: {
          shadowedPython: [
            {
              path: "py/b/pkg.py",
              name: "pkg",
              by: "root",
              heldBy: "py/a/pkg.py",
            },
          ],
          denied: 2,
        },
      }),
    ).body;
    const body = plain(raw);
    const shadowed = "Python module is shadowed by an earlier import root";
    expect(body.split(shadowed).length - 1).toBe(1);
    expect(section(body, "Across the map")).toContain(shadowed);
    const across = section(body, "Across the map");
    // the import answers' longer line stands for the search answer's shorter one
    expect(across).toContain(
      "2 denylisted files are left out of the map, with their imports",
    );
    expect(across.split("2 denylisted files are left out").length - 1).toBe(1);
  });

  it("keeps a line one language carries in that language's section", () => {
    const body = plain(limitsPage(tiny({ tiers: {} })).body);
    expect(section(body, "Python")).toContain(
      "no compiler ran for Python in this build",
    );
    expect(body.split("no compiler ran for Python").length - 1).toBe(2);
    expect(section(body, "Across the map")).not.toContain("no compiler ran");
  });

  it("lists the languages in the order the overview gives them", () => {
    const body = limitsPage(tiny()).body;
    const order = ["Python", "shell", "TypeScript"].map((h) =>
      body.indexOf(`\n## ${h}\n`),
    );
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});

describe("data-flows.md", () => {
  it("opens with the page-wide disclaimer", () => {
    const facts = tiny();
    const page = dataFlowsPage(facts, slotsFor(facts, NO_EXPLANATIONS));
    expect(page.path).toBe("architecture/data-flows.md");
    const [title, , disclaimer] = page.body.split("\n");
    expect(title).toBe("# Data flows");
    expect(disclaimer).toMatch(/^> \*\*Inferred\.\*\* /);
  });
});

describe("technical/<component>/README.md", () => {
  const pageOf = (facts: Facts, component: string) => {
    const page = componentPages(facts).find(
      (p) => p.title === `Component ${component}`,
    );
    if (page === undefined) throw new Error(`no page for ${component}`);
    return page;
  };
  const EXAMPLE = "expect(o.position(0)).toEqual([1, 0]);";

  it("writes one page per component, in the overview's order", () => {
    const facts = tiny();
    expect(componentPages(facts).map((p) => p.title)).toEqual(
      facts.components.map((c) => `Component ${c.path}`),
    );
    expect(pageOf(facts, "lib/").path).toBe("technical/lib/README.md");
  });

  it("lists its production files by rank and its test files", () => {
    const body = pageOf(tiny(), "lib/").body;
    expect(body.startsWith("# Component `lib/`\n")).toBe(true);
    const files = section(body, "Files");
    expect(files).toContain("| `lib/orbit.ts` | 16 | 1 | 3 | yes |");
    expect(files.indexOf("`lib/orbit.ts`")).toBeLessThan(
      files.indexOf("`lib/consts.ts`"),
    );
    expect(files).toContain("| `lib/orbit.test.ts` | 5 |");
  });

  it("draws its neighbourhood and links each neighbour's page", () => {
    const near = section(pageOf(tiny(), "lib/").body, "Neighbourhood");
    expect(near).toContain("```mermaid");
    expect(near).toContain('"lib/"');
    expect(near).toContain('"app/"');
    expect(near).toContain("(../app/README.md)");
  });

  it("lists its entry points, or says it has none", () => {
    expect(section(pageOf(tiny(), "app/").body, "Entry points")).toContain(
      "| `app/main.ts` | `bin` |",
    );
    expect(section(pageOf(tiny(), "lib/").body, "Entry points")).toContain(
      "None of its files is an entry point.",
    );
  });

  it("gives its top definitions with callers and callees, as code_callers counts them", () => {
    const defs = plain(section(pageOf(tiny(), "lib/").body, "Definitions"));
    const solve = defs.slice(defs.indexOf("### `solve`"));
    expect(solve).toContain(
      "Called at 3 sites from 3 definitions in 3 files: 3 bound, 0 scoped.",
    );
    expect(solve).toContain("`main` in `app/main.ts` (bound)");
    expect(solve).toContain(
      "Calls 1 definition at 1 site: `toAu` in `lib/units.ts` (bound)",
    );
  });

  it("says a type or a constant is used, not called", () => {
    const defs = section(pageOf(tiny(), "lib/").body, "Definitions");
    const au = defs.slice(defs.indexOf("### `AU`"));
    expect(au.split("\n### ")[0]).toContain(
      "- A constant is used, not called: `code_references` lists its uses.",
    );
    expect(au.split("\n### ")[0]).not.toContain("Called at");
  });

  it("says none when it holds no core file or entry point", () => {
    expect(pageOf(tiny(), "py/").body).toContain(
      "in all. None of its files is in the core set, and none is an entry point.",
    );
  });

  it("shows a test that calls a core definition, with snippets on", () => {
    const body = pageOf(tiny(), "lib/").body;
    expect(section(body, "Examples")).toContain(EXAMPLE);
  });

  it("shows no source line with snippets off", () => {
    const body = pageOf(
      factsOf(tinyContent(), "tiny", { snippets: false }),
      "lib/",
    ).body;
    expect(body).not.toContain(EXAMPLE);
    expect(section(body, "Examples")).toContain("snippets are off");
  });

  it("shows no source line when the map stores none", () => {
    const body = pageOf(tiny({ noSource: true }), "lib/").body;
    expect(body).not.toContain(EXAMPLE);
    expect(section(body, "Examples")).toContain("stores no source text");
  });
});

describe("usage/README.md", () => {
  const MANIFEST = '  "bin": { "tiny": "app/main.ts" },';
  const EXAMPLE = "expect(o.position(0)).toEqual([1, 0]);";
  // tiny with its package.json stored, and a console script that names Orbit.position, which a
  // test calls
  const content = (opts?: TinyOptions): StoreContent => {
    const c = tinyContent(opts);
    const withSource = opts?.noSource !== true;
    c.files = c.files.map((f) =>
      f.path === "package.json" ? { ...f, has_source: withSource ? 1 : 0 } : f,
    );
    if (withSource) {
      c.sources = [
        ...c.sources,
        {
          file_id: 12,
          text: [
            "{",
            '  "name": "tiny",',
            MANIFEST,
            '  "scripts": { "dev": "tsx app/main.ts" },',
            '  "orbit": "lib/orbit.ts:Orbit.position"',
            "}",
          ].join("\n"),
        },
      ].sort((a, b) => a.file_id - b.file_id);
    }
    // rows go by file, kind, manifest, line and name, so the new one goes before scripts/sync-
    const [bin, dev, ...rest] = c.entry_points;
    if (bin === undefined || dev === undefined) throw new Error("tiny changed");
    c.entry_points = [
      bin,
      dev,
      {
        file_id: 9,
        def_id: 11,
        kind: "console-script",
        manifest_file_id: 12,
        manifest_line: 5,
        name: "orbit",
      },
      ...rest,
    ];
    c.files = c.files.map((f) =>
      f.path === "lib/orbit.ts" ? { ...f, entry: 1 } : f,
    );
    return c;
  };

  it("lists every entry point under the manifest that launches it, dev scripts included", () => {
    const page = usagePage(factsOf(content()));
    expect(page.path).toBe("usage/README.md");
    expect(page.body.startsWith("# Usage guide\n")).toBe(true);
    const pkg = section(page.body, "`package.json`");
    const at = (s: string) => pkg.indexOf(s);
    expect(at("### `tiny`: command installed by the package")).toBeGreaterThan(
      0,
    );
    expect(at("### `dev`: development script")).toBeGreaterThan(
      at("### `tiny`"),
    );
    expect(at("### `orbit`: Python console script")).toBeGreaterThan(
      at("### `dev`"),
    );
    expect(pkg).toContain("Line 3 starts `app/main.ts`.");
    expect(pkg).toContain("Line 5 starts `Orbit.position` in `lib/orbit.ts`.");
    expect(section(page.body, "`scripts/sync-`")).toContain(
      "### `scripts/sync-`: executable file with a shebang",
    );
  });

  it("quotes the manifest line and a test that calls the entry point, with snippets on", () => {
    const body = usagePage(factsOf(content())).body;
    expect(body).toContain(MANIFEST);
    const orbit = body.slice(body.indexOf("### `orbit`"));
    expect(orbit).toContain("Exercised by `lib/orbit.test.ts` at line 4:");
    expect(orbit).toContain(EXAMPLE);
    const tinyBin = body.slice(
      body.indexOf("### `tiny`"),
      body.indexOf("### `dev`"),
    );
    expect(tinyBin).toContain("No test in the map calls into it.");
  });

  it("quotes no source line with snippets off", () => {
    const body = usagePage(
      factsOf(content(), "tiny", { snippets: false }),
    ).body;
    expect(body).not.toContain(MANIFEST);
    expect(body).not.toContain(EXAMPLE);
    expect(body).toContain(
      "Source lines are left out: snippets are off for this repo.",
    );
  });

  it("quotes no source line when the map stores none", () => {
    const body = usagePage(factsOf(content({ noSource: true }))).body;
    expect(body).not.toContain(EXAMPLE);
    expect(body).toContain(
      "Source lines are left out: the map stores no source text.",
    );
  });

  it("says when the map found no entry point", () => {
    const body = usagePage(factsOf(emptyContent("e"), "e")).body;
    expect(body).toContain("The map found no entry point.");
  });
});
