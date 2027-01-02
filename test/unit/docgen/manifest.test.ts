// manifest.json, schema 1: what the docs hold, as data, with a contentHash that a docs-only
// commit does not move.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ExplainRead } from "../../../src/docgen/explain.js";
import { buildDocs, MANIFEST_SCHEMA } from "../../../src/docgen/index.js";
import {
  MANIFEST_KEYS,
  parseDocsManifest,
} from "../../../src/docgen/marker.js";
import { slotKey } from "../../../src/docgen/slots.js";
import type { StoreContent } from "../../../src/store/index.js";
import { fixedHost } from "../../helpers/fixed-host.js";
import { miniStore } from "../../helpers/mini-store.js";
import { tinyContent } from "../../helpers/tiny.js";

const atCommit = (sha: string): StoreContent => {
  const c = tinyContent();
  const [meta] = c.meta;
  if (meta === undefined) throw new Error("no meta row");
  c.meta = [{ ...meta, commit_sha: sha }];
  return c;
};

const build = (content: StoreContent, explain?: ExplainRead) => {
  const built = buildDocs({
    host: fixedHost({ tiny: miniStore(content) }),
    repo: "tiny",
    levels: ["architecture", "technical"],
    kept: [],
    ...(explain === undefined ? {} : { explain }),
    onInternalError: (err) => {
      throw err;
    },
  });
  if (!built.ok) throw new Error(built.error.message);
  const file = (path: string) => {
    const found = built.files.find((f) => f.path === path);
    if (found === undefined) throw new Error(`no ${path}`);
    return found.content;
  };
  const text = file("manifest.json");
  return { built, text, manifest: JSON.parse(text), file };
};

const A = "a".repeat(40);
const B = "b".repeat(40);

describe("manifest.json", () => {
  it("holds its fields in a fixed order, as two-space JSON with a final newline", () => {
    const { text, manifest } = build(atCommit(A));
    expect(Object.keys(manifest)).toEqual([
      "generator",
      "schema",
      "hakutaku",
      "repo",
      "builtCommit",
      "contentHash",
      "levels",
      "edgeKinds",
      "brief",
      "pages",
      "slots",
      "rejectedHops",
      "moved",
      "orphans",
      "refused",
      "kept",
    ]);
    expect(manifest.schema).toBe(MANIFEST_SCHEMA);
    expect(manifest.edgeKinds).toEqual(["call", "import"]);
    expect(manifest.contentHash).toMatch(/^[0-9a-f]{64}$/);
    expect(text.endsWith("}\n")).toBe(true);
    expect(text).toBe(`${JSON.stringify(manifest, null, 2)}\n`);
  });

  it("lists each page's diagrams as data", () => {
    const { manifest } = build(atCommit(A));
    const overview = manifest.pages.find(
      (p: { path: string }) => p.path === "architecture/overview.md",
    );
    const [diagram] = overview.diagrams;
    expect(diagram.name).toBe("components");
    expect(diagram.nodes[0]).toEqual({ id: "tiny:lib/", label: "lib/" });
    expect(Object.keys(diagram.edges[0])).toEqual([
      "from",
      "to",
      "label",
      "style",
    ]);
    expect(diagram.leftOut).toBe(0);
  });

  it("gives the same contentHash at a docs-only commit, and another for a changed explanation", () => {
    const a = build(atCommit(A));
    const b = build(atCommit(B));
    expect(a.manifest.builtCommit).not.toBe(b.manifest.builtCommit);
    expect(a.file("README.md")).not.toBe(b.file("README.md"));
    expect(b.manifest.contentHash).toBe(a.manifest.contentHash);

    const key = slotKey("summary", "tiny:lib/");
    const explain = (body: string): ExplainRead => ({
      explanations: new Map([[key, { key, hash: "c".repeat(64), body }]]),
      problems: [],
    });
    const one = build(atCommit(A), explain("One reading."));
    const two = build(atCommit(A), explain("Another reading."));
    expect(one.manifest.contentHash).not.toBe(a.manifest.contentHash);
    expect(two.manifest.contentHash).not.toBe(one.manifest.contentHash);
  });

  it("lists every slot, and a data flow's hops with their notes", () => {
    const key = slotKey("data-flow", "tiny:app/main.ts");
    const { manifest } = build(atCommit(A), {
      explanations: new Map([
        [
          key,
          {
            key,
            hash: "c".repeat(64),
            hops: [
              {
                from: "tiny:app/main.ts",
                to: "tiny:lib/orbit.ts",
                note: "Imports it.",
              },
              {
                from: "tiny:lib/orbit.ts",
                to: "tiny:py/pkg/util.py",
                note: "Guesses.",
              },
              { from: "tiny:lib/orbit.ts", to: "tiny:gone.ts", note: "No." },
            ],
            body: "",
          },
        ],
      ]),
      problems: [],
    });
    expect(manifest.slots).toHaveLength(7);
    const flow = manifest.slots.find((s: { key: string }) => s.key === key);
    expect(Object.keys(flow)).toEqual([
      "key",
      "kind",
      "target",
      "page",
      "hash",
      "status",
      "hops",
    ]);
    expect(flow.status).toBe("stale");
    expect(flow.hops).toEqual([
      {
        from: "tiny:app/main.ts",
        to: "tiny:lib/orbit.ts",
        status: "confirmed",
        edge: "import",
        note: "Imports it.",
      },
      {
        from: "tiny:lib/orbit.ts",
        to: "tiny:py/pkg/util.py",
        status: "inferred",
        edge: null,
        note: "Guesses.",
      },
    ]);
    expect(manifest.rejectedHops).toEqual([
      {
        file: `${key}.md`,
        hop: 3,
        from: "tiny:lib/orbit.ts",
        to: "tiny:gone.ts",
        reason: "tiny:gone.ts: the map holds no such node",
      },
    ]);
    const summary = manifest.slots.find(
      (s: { key: string }) => s.key === slotKey("summary", "tiny:lib/"),
    );
    expect(summary.hops).toBeNull();
  });
});

it("writes a manifest that parseDocsManifest reads as hakutaku's, and nothing close to it passes", () => {
  const golden = readFileSync(
    new URL("../../golden/docs/observatory/manifest.json", import.meta.url),
    "utf8",
  );
  expect(Object.keys(JSON.parse(golden))).toEqual(MANIFEST_KEYS);
  const parsed = parseDocsManifest(golden);
  expect(parsed?.brief).toBe("brief.md");
  expect(parsed?.pages).toContain("architecture/overview.md");
  const value = JSON.parse(golden) as Record<string, unknown>;
  const { kept, ...rest } = value;
  for (const text of [
    `${JSON.stringify(value, null, 2)}`, // no final newline
    `${JSON.stringify(value)}\n`, // not two-space
    `${JSON.stringify({ ...rest, extra: 1, kept }, null, 2)}\n`, // a key too many
    `${JSON.stringify({ ...value, schema: 2 }, null, 2)}\n`,
    `${JSON.stringify({ ...value, pages: [{ title: "x" }] }, null, 2)}\n`,
  ]) {
    expect(parseDocsManifest(text)).toBe(null);
  }
});
