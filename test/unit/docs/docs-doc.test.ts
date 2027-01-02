// docs/docs.md against the code it describes: its byline and its sections, in order; its usage
// line, word for word; the default output directory, the brief's path and the explain folder; the
// caps it states, on diagrams, hops, notes and explain files; the inferred and stale lines as the
// pages print them; the slot kinds and the edge kinds that confirm a hop; and the manifest's schema
// and its keys, in the order the golden manifest holds them.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import {
  MAX_EXPLAIN_BYTES,
  MAX_EXPLAIN_FILES,
  MAX_HOPS,
  MAX_NOTE,
} from "../../../src/docgen/explain.js";
import { DRAWN_HOPS, EDGE_KINDS } from "../../../src/docgen/flows.js";
import { MANIFEST_SCHEMA } from "../../../src/docgen/manifest.js";
import { DIAGRAM_CAP } from "../../../src/docgen/mermaid.js";
import {
  BRIEF_PATH,
  DEFAULT_OUT,
  EXPLAIN_DIR,
} from "../../../src/docgen/output.js";
import { INFERRED, SLOT_KINDS, STALE_NOTE } from "../../../src/docgen/slots.js";

const source = (p: string): string =>
  readFileSync(new URL(`../../../${p}`, import.meta.url), "utf8");
const doc = source("docs/docs.md");
// the doc as one line of prose, its line breaks read as spaces
const flat = doc.replace(/\s+/g, " ");
const sectionOf = (heading: string): string => {
  const start = doc.indexOf(`\n## ${heading}\n`);
  if (start === -1) throw new Error(`docs.md has no section ${heading}`);
  const end = doc.indexOf("\n## ", start + 1);
  return doc.slice(start, end === -1 ? undefined : end);
};

it("names its author and keeps its sections, in order", () => {
  expect(
    doc.startsWith("Author: d3vn0mi.\n\n# Generated documentation\n"),
  ).toBe(true);
  expect(
    doc
      .split("\n")
      .filter((l) => l.startsWith("## "))
      .map((l) => l.slice(3)),
  ).toEqual([
    "Running it",
    "What it writes",
    "Explanations",
    "The brief",
    "The manifest",
    "Committing the docs",
  ]);
});

it("quotes the usage line as docs prints it, and names each option", () => {
  const usage = source("src/cli/commands/docs.ts").match(
    /const USAGE =\s*"(usage: hakutaku docs [^"\\]*)\\n";/,
  )?.[1];
  if (usage === undefined) throw new Error("docs.ts has no USAGE line");
  const running = sectionOf("Running it");
  expect(running).toContain(`\`\`\`text\n${usage}\n\`\`\``);
  for (const option of usage.match(/--[a-z]+(?: [^\]]+)?/g) ?? []) {
    expect(running, option).toContain(
      `| \`${option.replace(/\|/g, "\\|")}\` |`,
    );
  }
});

it("states the paths and caps the code holds", () => {
  expect(sectionOf("Running it")).toContain(`\`${DEFAULT_OUT}\``);
  expect(sectionOf("What it writes")).toContain(`  ${BRIEF_PATH} `);
  expect(sectionOf("What it writes")).toContain(`  ${EXPLAIN_DIR}/ `);
  expect(flat).toContain(`diagram draw at most ${DIAGRAM_CAP} nodes`);
  expect(flat).toContain(
    `a data flow draws its first ${DRAWN_HOPS} steps, so at most ${2 * DRAWN_HOPS} nodes`,
  );
  expect(flat).toContain(`reads at most ${MAX_EXPLAIN_FILES} explain files`);
  expect(flat).toContain(`draws the first ${DRAWN_HOPS} in a diagram`);
  expect(flat).toContain(`a note of at most ${MAX_NOTE} characters`);
  expect(flat).toContain(`a flow has at most ${MAX_HOPS} hops`);
  expect(flat).toContain(`of at most ${MAX_EXPLAIN_BYTES / 1024} KiB`);
});

it("quotes the inferred and stale lines, and names every slot kind and edge kind", () => {
  // the doc runs the bold label into its own sentence
  const [label, rest] = INFERRED.split("** ");
  expect(flat).toContain(`${label}** ${rest}`);
  expect(flat).toContain(STALE_NOTE.split(" ")[0]);
  for (const kind of SLOT_KINDS) {
    expect(sectionOf("Explanations"), kind).toContain(`| \`${kind}\` |`);
  }
  expect(flat).toContain(
    `the edge kinds that confirm a hop (${EDGE_KINDS.map((k) => `\`${k}\``).join(", ")})`,
  );
});

it("gives the manifest's schema, and its keys in the order the manifest holds them", () => {
  const manifest = JSON.parse(
    source("test/golden/docs/observatory/manifest.json"),
  ) as Record<string, unknown>;
  expect(manifest.schema).toBe(MANIFEST_SCHEMA);
  const section = sectionOf("The manifest");
  expect(section).toContain(`Schema ${MANIFEST_SCHEMA}`);
  const named = [...section.matchAll(/^\| ([^|]+) \|/gm)]
    .slice(1)
    .flatMap((m) => [...(m[1] ?? "").matchAll(/`([a-zA-Z]+)`/g)])
    .map((m) => m[1]);
  expect(named).toEqual(Object.keys(manifest));
});
