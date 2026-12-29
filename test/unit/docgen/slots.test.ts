// Explanation slots: their keys and source hashes, the explain/ files and their refusals, and
// how a fresh, stale or missing explanation is written into its page.
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  type ExplainRead,
  MAX_EXPLAIN_BYTES,
  NO_EXPLANATIONS,
  parseExplain,
  readExplain,
} from "../../../src/docgen/explain.js";
import { type Facts, gatherFacts } from "../../../src/docgen/facts.js";
import { buildDocs, slotsFor } from "../../../src/docgen/index.js";
import {
  INFERRED,
  STALE_NOTE,
  slotKey,
  sourceHash,
} from "../../../src/docgen/slots.js";
import { fixedHost } from "../../helpers/fixed-host.js";
import { miniStore } from "../../helpers/mini-store.js";
import { tinyContent } from "../../helpers/tiny.js";

const made: string[] = [];
afterAll(() => {
  for (const dir of made.splice(0))
    rmSync(dir, { recursive: true, force: true });
});
const tempDir = () => {
  const dir = mkdtempSync(join(tmpdir(), "hakutaku-explain-"));
  made.push(dir);
  return dir;
};

const HASH = "a".repeat(64);
const file = (key: string, hash: string, body: string) =>
  `---\n${JSON.stringify({ key, hash })}\n---\n${body}`;

const host = () => fixedHost({ tiny: miniStore(tinyContent()) });
const tinyFacts = (): Facts => {
  const out = gatherFacts(host(), "tiny", (err) => {
    throw err;
  });
  if (!out.ok) throw new Error(out.error.message);
  return out.facts;
};

describe("slotKey", () => {
  it("is the kind, a readable name and a hash of the target, always", () => {
    expect(slotKey("summary", "tiny:lib/")).toMatch(
      /^summary-lib-[0-9a-f]{8}$/,
    );
    expect(slotKey("summary", "tiny:")).toMatch(/^summary-repo-[0-9a-f]{8}$/);
    expect(slotKey("summary", "tiny:web/src/sky/")).toMatch(
      /^summary-web-src-sky-[0-9a-f]{8}$/,
    );
  });

  it("does not move when a colliding component arrives, and differs from it", () => {
    const before = slotKey("summary", "tiny:web/");
    expect(slotKey("summary", "tiny:web/")).toBe(before);
    expect(slotKey("summary", "tiny:Web/")).not.toBe(before);
  });

  it("does not depend on the repo's id", () => {
    expect(slotKey("summary", "a:lib/")).toBe(slotKey("summary", "b:lib/"));
  });
});

describe("sourceHash", () => {
  const files = [
    { path: "lib/b.ts", blob: "2".repeat(40) },
    { path: "lib/a.ts", blob: "1".repeat(40) },
  ];

  it("is pinned: a change of its input form would make every explanation stale", () => {
    expect(sourceHash("summary", files)).toBe(
      "80744e5b6b254ea289a03f8799d79ea36794389f0213635327037e81a162f39a",
    );
  });

  it("does not depend on the order of the files", () => {
    expect(sourceHash("summary", [...files].reverse())).toBe(
      sourceHash("summary", files),
    );
  });

  it("changes with a file's content", () => {
    expect(
      sourceHash("summary", [
        files[0],
        { path: "lib/a.ts", blob: "3".repeat(40) },
      ]),
    ).not.toBe(sourceHash("summary", files));
  });
});

describe("parseExplain", () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  const name = "summary-lib-00000000.md";
  const key = "summary-lib-00000000";

  it("reads the key, the hash and the body", () => {
    expect(parseExplain(name, bytes(file(key, HASH, "Body.\n")))).toEqual({
      key,
      hash: HASH,
      body: "Body.\n",
    });
  });

  it.each([
    ["no opening line", `${JSON.stringify({ key, hash: HASH })}\n---\nx`],
    ["no closing line", `---\n${JSON.stringify({ key, hash: HASH })}\nx`],
    ["not JSON", "---\n{key: 1}\n---\nx"],
    ["an array", "---\n[]\n---\nx"],
    [
      "an unknown field",
      `---\n${JSON.stringify({ key, hash: HASH, run: "x" })}\n---\nx`,
    ],
    ["a key that is not the name", file("summary-other-00000000", HASH, "x")],
    ["a malformed key", file("../x", HASH, "x")],
    ["a short hash", file(key, "abc", "x")],
    ["an uppercase hash", file(key, "A".repeat(64), "x")],
    [
      "a key inherited, not own",
      `---\n{"__proto__": {"key": "${key}"}, "hash": "${HASH}"}\n---\nx`,
    ],
  ])("refuses %s", (_what, text) => {
    expect(typeof parseExplain(name, bytes(text))).toBe("string");
  });

  it("refuses bytes that are not UTF-8", () => {
    const bad = new Uint8Array([...bytes(file(key, HASH, "")), 0xff, 0xfe]);
    expect(parseExplain(name, bad)).toBe("not valid UTF-8");
  });
});

describe("readExplain", () => {
  it("reads every .md file, refuses links and oversize files, and passes over the rest", () => {
    const dir = tempDir();
    const ok = slotKey("summary", "tiny:lib/");
    writeFileSync(join(dir, `${ok}.md`), file(ok, HASH, "Fine."));
    writeFileSync(
      join(dir, "summary-big-00000000.md"),
      file("summary-big-00000000", HASH, "x".repeat(MAX_EXPLAIN_BYTES)),
    );
    const outside = join(tempDir(), "secret.md");
    writeFileSync(outside, file("summary-link-00000000", HASH, "secret"));
    symlinkSync(outside, join(dir, "summary-link-00000000.md"));
    writeFileSync(join(dir, "notes.txt"), "ignored");
    mkdirSync(join(dir, "sub.md"));
    const read = readExplain(dir);
    expect([...read.explanations.keys()]).toEqual([ok]);
    expect(read.problems).toEqual([
      {
        file: "summary-big-00000000.md",
        reason: `larger than ${MAX_EXPLAIN_BYTES} bytes`,
      },
      { file: "summary-link-00000000.md", reason: "a symbolic link" },
    ]);
  });

  it("reads nothing from a directory that does not exist", () => {
    expect(readExplain(join(tempDir(), "explain"))).toEqual({
      explanations: new Map(),
      problems: [],
    });
  });
});

describe("Slots", () => {
  const facts = tinyFacts();
  const lib = facts.components.find((c) => c.path === "lib/");
  if (lib === undefined) throw new Error("no lib/");
  const key = slotKey("summary", lib.id);
  const files = [...facts.ix.files.values()].filter(
    (f) => f.componentId === facts.ix.componentByPath.get("lib/")?.id,
  );
  const page = "technical/lib/README.md";
  const readOf = (hash: string, body: string): ExplainRead => ({
    explanations: new Map([[key, { key, hash, body }]]),
    problems: [],
  });
  const hashNow = () => {
    const slots = slotsFor(facts, NO_EXPLANATIONS);
    slots.render(page, "summary", lib.id, files, 2);
    return slots.all()[0]?.hash ?? "";
  };

  it("writes a placeholder outside any block for a missing explanation", () => {
    const slots = slotsFor(facts, NO_EXPLANATIONS);
    const out = slots.render(page, "summary", lib.id, files, 2).join("\n");
    expect(out).toContain(`explain/${key}.md`);
    expect(out.startsWith(">")).toBe(false);
    expect(slots.all()).toEqual([
      {
        key,
        kind: "summary",
        target: lib.id,
        hash: hashNow(),
        page,
        status: "missing",
      },
    ]);
  });

  it("writes a fresh explanation inside one block, under hakutaku's opener", () => {
    const slots = slotsFor(facts, readOf(hashNow(), "# Notes\n\nMODEL text."));
    const out = slots.render(page, "summary", lib.id, files, 2);
    const block = out[0].split("\n");
    expect(block[0]).toBe(`> ${INFERRED}`);
    expect(block.every((line) => line.startsWith(">"))).toBe(true);
    expect(block).toContain("> ### Notes");
    expect(block).toContain("> MODEL text\\.");
    expect(out[1]).toBe("");
    expect(slots.all()[0]?.status).toBe("fresh");
  });

  it("marks an explanation stale when its hash is not the source's", () => {
    const slots = slotsFor(facts, readOf(HASH, "Old."));
    const block = slots.render(page, "summary", lib.id, files, 2)[0];
    expect(block).toContain(`> ${STALE_NOTE}`);
    expect(slots.all()[0]?.status).toBe("stale");
  });

  it("links pages and stable IDs the docs resolve, and writes any other target as text", () => {
    const body = [
      "[overview](architecture/overview.md)",
      "[app](tiny:app/)",
      "[main](tiny:app/main.ts#main)",
      "[up](technical/../x.md)",
      "[junk](tiny:lib/junk)",
      "[other](other:lib/)",
      "[a](b)(c)](architecture/overview.md)",
    ].join("\n\n");
    const slots = slotsFor(facts, readOf(hashNow(), body));
    const out = slots.render(page, "summary", lib.id, files, 2)[0];
    expect(out).toContain("[overview](../../architecture/overview.md)");
    expect(out).toContain("[app](../app/README.md)");
    expect(out).toContain("[main](../app/README.md)");
    for (const target of ["technical/../x.md", "tiny:lib/junk", "other:lib/"]) {
      expect(out).not.toContain(`](${target})`);
    }
    expect(out).not.toMatch(/(^|[^\\])\]\((?!\.\.\/)/m);
  });
});

describe("buildDocs", () => {
  it("knows every slot of both levels, whatever levels it writes", () => {
    const built = buildDocs({
      host: host(),
      repo: "tiny",
      levels: ["architecture"],
      kept: [],
      onInternalError: (err) => {
        throw err;
      },
    });
    if (!built.ok) throw new Error(built.error.message);
    expect(built.slots.map((s) => s.page)).toEqual([
      "architecture/overview.md",
      "technical/lib/README.md",
      "technical/app/README.md",
      "technical/py/README.md",
      "technical/scripts/README.md",
    ]);
    expect(built.files.some((f) => f.path.startsWith("technical/"))).toBe(
      false,
    );
  });
});
