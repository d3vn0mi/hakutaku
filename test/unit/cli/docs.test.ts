// hakutaku docs: its arguments, its output directory, its refusals and its summary, on the tiny
// store registered as tiny.
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { expect, it } from "vitest";
import { type CliIO, COMMANDS } from "../../../src/cli/commands/index.js";
import { main } from "../../../src/cli/main.js";
import { MARKER } from "../../../src/docgen/marker.js";
import { slotKey } from "../../../src/docgen/slots.js";
import { findEntry, storePathFor } from "../../../src/registry/index.js";
import { useRegisteredTiny } from "../../helpers/registry.js";
import { TINY_COMMIT } from "../../helpers/tiny.js";

useRegisteredTiny();

const capture = () => {
  const c = { out: "", err: "" };
  const io: CliIO = {
    stdout: (s) => {
      c.out += s;
    },
    stderr: (s) => {
      c.err += s;
    },
    stdin: new PassThrough(),
    env: {},
    isTTY: false,
  };
  return { c, io };
};

const USAGE =
  "usage: hakutaku docs <id> [--out <dir>] [--level both|technical|architecture] [--force]\n";

const checkout = () => {
  const entry = findEntry("tiny");
  if (entry === null) throw new Error("tiny is not registered");
  return entry.source;
};
const docsDir = () => join(checkout(), "docs/hakutaku");

it("is registered as docs, right after view and before mcp", () => {
  const names = COMMANDS.map((command) => command.name);
  expect(names.indexOf("docs")).toBe(names.indexOf("view") + 1);
  expect(names.indexOf("mcp")).toBe(names.indexOf("docs") + 1);
});

it.each([
  [[], "expected one <id>, got 0"],
  [["tiny", "other"], "expected one <id>, got 2"],
  [
    ["tiny", "--level", "deep"],
    "--level must be both, technical or architecture",
  ],
  [["tiny", "--out", ""], "--out is empty"],
  [["tiny", "--bogus"], "Unknown option '--bogus'"],
])("refuses %j with exit 2", async (argv, message) => {
  const { c, io } = capture();
  expect(await main(["docs", ...argv], io)).toBe(2);
  expect(c.err).toContain(message);
  expect(c.err.endsWith(USAGE)).toBe(true);
  expect(c.out).toBe("");
});

it("refuses an unknown repo with exit 2", async () => {
  const { c, io } = capture();
  expect(await main(["docs", "nope"], io)).toBe(2);
  expect(c.err).toMatch(/nope/);
});

it("fails with exit 1 and names hakutaku map when there is no store", async () => {
  rmSync(storePathFor("tiny"));
  const { c, io } = capture();
  expect(await main(["docs", "tiny"], io)).toBe(1);
  expect(c.err).toContain("hakutaku map");
  expect(existsSync(docsDir())).toBe(false);
});

it("writes the index and the manifest into docs/hakutaku/ by default", async () => {
  const { c, io } = capture();
  expect(await main(["docs", "tiny"], io)).toBe(0);
  const index = readFileSync(join(docsDir(), "README.md"), "utf8");
  expect(index.startsWith(`${MARKER}\n`)).toBe(true);
  expect(index).toContain(TINY_COMMIT.slice(0, 12));
  const manifest = JSON.parse(
    readFileSync(join(docsDir(), "manifest.json"), "utf8"),
  );
  expect(manifest.generator).toBe("hakutaku docs");
  expect(manifest.schema).toBe(1);
  expect(manifest.builtCommit).toBe(TINY_COMMIT.slice(0, 12));
  expect(c.out).toContain("docs/hakutaku");
  expect(c.err).toBe("");
});

it("writes the same bytes on a second run of the same store", async () => {
  const first = capture();
  expect(await main(["docs", "tiny"], first.io)).toBe(0);
  const before = readFileSync(join(docsDir(), "manifest.json"), "utf8");
  const second = capture();
  expect(await main(["docs", "tiny"], second.io)).toBe(0);
  expect(readFileSync(join(docsDir(), "manifest.json"), "utf8")).toBe(before);
  expect(second.c.out).toMatch(/0 written/);
});

it("says in its summary, and only there, that the store is stale", async () => {
  writeFileSync(
    join(checkout(), ".git/refs/heads/main"),
    `${"f".repeat(40)}\n`,
  );
  const { c, io } = capture();
  expect(await main(["docs", "tiny"], io)).toBe(0);
  expect(c.out).toMatch(/stale/);
  expect(readFileSync(join(docsDir(), "README.md"), "utf8")).not.toMatch(
    /stale/i,
  );
});

it("takes an explicit --out outside the checkout", async () => {
  const out = join(tmpdir(), `hakutaku-docs-out-${process.pid}`);
  rmSync(out, { recursive: true, force: true });
  try {
    const { io } = capture();
    expect(await main(["docs", "tiny", "--out", out], io)).toBe(0);
    expect(existsSync(join(out, "README.md"))).toBe(true);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

it("refuses a default directory reached through a symlink, with exit 1", async () => {
  symlinkSync(tmpdir(), join(checkout(), "docs"));
  const { c, io } = capture();
  expect(await main(["docs", "tiny"], io)).toBe(1);
  expect(c.err).toMatch(/symlink/);
});

it("refuses an unmarked file, then with --force goes on and leaves it alone", async () => {
  mkdirSync(docsDir(), { recursive: true });
  writeFileSync(join(docsDir(), "notes.md"), "hand-written\n");
  const refused = capture();
  expect(await main(["docs", "tiny"], refused.io)).toBe(1);
  expect(refused.c.err).toContain("notes.md");
  expect(existsSync(join(docsDir(), "manifest.json"))).toBe(false);

  const forced = capture();
  expect(await main(["docs", "tiny", "--force"], forced.io)).toBe(0);
  expect(readFileSync(join(docsDir(), "notes.md"), "utf8")).toBe(
    "hand-written\n",
  );
  expect(existsSync(join(docsDir(), "manifest.json"))).toBe(true);
  expect(forced.c.out).toMatch(/left alone.*notes\.md/s);
});

it("names each explain file in the brief from the repository's root", async () => {
  expect(await main(["docs", "tiny"], capture().io)).toBe(0);
  const brief = readFileSync(join(docsDir(), "brief.md"), "utf8");
  expect(brief).toContain(
    "`docs/hakutaku/explain/<key>.md`, a path from the repository's root",
  );
  expect(brief).toMatch(
    /- File: `docs\/hakutaku\/explain\/summary-[a-z0-9-]+\.md`/,
  );
});

it("refuses an unmarked file where it writes a page, even with --force, and writes nothing", async () => {
  mkdirSync(docsDir(), { recursive: true });
  writeFileSync(join(docsDir(), "README.md"), "hand-written\n");
  for (const args of [
    ["docs", "tiny"],
    ["docs", "tiny", "--force"],
  ]) {
    const refused = capture();
    expect(await main(args, refused.io)).toBe(1);
    expect(refused.c.err).toContain(
      "hakutaku docs: README.md in the output directory was not written by hakutaku",
    );
  }
  expect(readFileSync(join(docsDir(), "README.md"), "utf8")).toBe(
    "hand-written\n",
  );
  expect(existsSync(join(docsDir(), "manifest.json"))).toBe(false);
});

it("writes the architecture overview with its component diagram, linked from the index", async () => {
  const { io } = capture();
  expect(await main(["docs", "tiny"], io)).toBe(0);
  const overview = readFileSync(
    join(docsDir(), "architecture/overview.md"),
    "utf8",
  );
  expect(overview.startsWith(`${MARKER}\n# Architecture overview\n`)).toBe(
    true,
  );
  expect(overview).toContain("```mermaid\nflowchart LR\n");
  expect(readFileSync(join(docsDir(), "README.md"), "utf8")).toContain(
    "[Architecture overview](architecture/overview.md)",
  );
});

it("with --level technical writes no architecture page and keeps one already there", async () => {
  expect(await main(["docs", "tiny"], capture().io)).toBe(0);
  expect(
    await main(["docs", "tiny", "--level", "technical"], capture().io),
  ).toBe(0);
  expect(existsSync(join(docsDir(), "architecture/overview.md"))).toBe(true);
  const manifest = JSON.parse(
    readFileSync(join(docsDir(), "manifest.json"), "utf8"),
  );
  expect(manifest.levels).toEqual(["technical"]);
  expect(
    manifest.pages.every(
      (p: { level: string | null }) => p.level !== "architecture",
    ),
  ).toBe(true);
  expect(manifest.kept).toEqual([
    "architecture/data-flows.md",
    "architecture/entry-points.md",
    "architecture/limits.md",
    "architecture/overview.md",
    "architecture/quality.md",
  ]);
});

it("with --level architecture writes no technical page and keeps one already there", async () => {
  expect(await main(["docs", "tiny"], capture().io)).toBe(0);
  expect(
    await main(["docs", "tiny", "--level", "architecture"], capture().io),
  ).toBe(0);
  expect(existsSync(join(docsDir(), "technical/lib/README.md"))).toBe(true);
  const manifest = JSON.parse(
    readFileSync(join(docsDir(), "manifest.json"), "utf8"),
  );
  expect(manifest.levels).toEqual(["architecture"]);
  expect(
    manifest.pages.every(
      (p: { level: string | null }) => p.level !== "technical",
    ),
  ).toBe(true);
  expect(manifest.kept).toEqual([
    "technical/app/README.md",
    "technical/lib/README.md",
    "technical/py/README.md",
    "technical/scripts/README.md",
    "usage/README.md",
  ]);
  // a kept page is named, not linked: this run did not write it, and does not vouch for it
  const index = readFileSync(join(docsDir(), "README.md"), "utf8");
  const earlier = index.slice(index.indexOf("## From an earlier run"));
  expect(earlier).toContain("- `technical/lib/README.md`");
  expect(earlier).not.toContain("](");
});

it("with --level architecture on a fresh directory writes no technical page", async () => {
  expect(
    await main(["docs", "tiny", "--level", "architecture"], capture().io),
  ).toBe(0);
  expect(existsSync(join(docsDir(), "technical"))).toBe(false);
  expect(existsSync(join(docsDir(), "architecture/overview.md"))).toBe(true);
});

it("counts the explanations of the levels it writes, and reports refused files", async () => {
  const explain = join(docsDir(), "explain");
  mkdirSync(explain, { recursive: true });
  writeFileSync(join(explain, "summary-bad-00000000.md"), "no front matter");
  const first = capture();
  expect(await main(["docs", "tiny"], first.io)).toBe(0);
  expect(first.c.out).toContain("explanations: 0 fresh, 0 stale, 7 missing");
  expect(first.c.out).toContain(
    'explain/summary-bad-00000000.md: the front matter must open with a line "---"; it is left alone and not shown',
  );
  const technical = capture();
  expect(
    await main(["docs", "tiny", "--level", "technical"], technical.io),
  ).toBe(0);
  expect(technical.c.out).toContain(
    "explanations: 0 fresh, 0 stale, 4 missing",
  );
});

it("leaves every file of explain/ as it found it", async () => {
  const explain = join(docsDir(), "explain");
  mkdirSync(join(explain, "sub"), { recursive: true });
  const files: Record<string, string> = {
    "summary-lib-00000000.md": "---\n{}\n---\nx",
    "notes.txt": "kept",
    "sub/deep.md": "kept too",
  };
  for (const [path, text] of Object.entries(files)) {
    writeFileSync(join(explain, path), text);
  }
  expect(await main(["docs", "tiny"], capture().io)).toBe(0);
  expect(await main(["docs", "tiny"], capture().io)).toBe(0);
  for (const [path, text] of Object.entries(files)) {
    expect(readFileSync(join(explain, path), "utf8")).toBe(text);
  }
  expect(readdirSync(explain).sort()).toEqual(
    ["notes.txt", "sub", "summary-lib-00000000.md"].sort(),
  );
});

it("reports an orphaned explanation and leaves its file alone", async () => {
  const explain = join(docsDir(), "explain");
  mkdirSync(explain, { recursive: true });
  const key = slotKey("summary", "tiny:gone/");
  const text = `---\n${JSON.stringify({ key, hash: "a".repeat(64), target: "tiny:gone/" })}\n---\nOld.`;
  writeFileSync(join(explain, `${key}.md`), text);
  const run = capture();
  expect(await main(["docs", "tiny"], run.io)).toBe(0);
  expect(run.c.out).toContain(
    `explain/${key}.md: orphaned, no slot has its key or its target tiny:gone/; it is left alone`,
  );
  expect(readFileSync(join(explain, `${key}.md`), "utf8")).toBe(text);
});

it("reports a data-flow hop the map cannot place", async () => {
  const explain = join(docsDir(), "explain");
  mkdirSync(explain, { recursive: true });
  const key = slotKey("data-flow", "tiny:app/main.ts");
  const hops = [
    { from: "tiny:app/main.ts", to: "tiny:app/gone.ts", note: "x" },
  ];
  writeFileSync(
    join(explain, `${key}.md`),
    `---\n${JSON.stringify({ key, hash: "a".repeat(64), hops })}\n---\n`,
  );
  const run = capture();
  expect(await main(["docs", "tiny"], run.io)).toBe(0);
  expect(run.c.out).toContain(
    `explain/${key}.md: hop 1 is left out, tiny:app/gone.ts: the map holds no such node; the flow is marked stale`,
  );
});
