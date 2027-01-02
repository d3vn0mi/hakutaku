// Data flows: the hops a data-flow explanation names, checked against the store, and how a
// flow is written into data-flows.md.
import { describe, expect, it } from "vitest";
import {
  type ExplainRead,
  type Hop,
  MAX_HOPS,
  MAX_NOTE,
  parseExplain,
} from "../../../src/docgen/explain.js";
import { type Facts, gatherFacts } from "../../../src/docgen/facts.js";
import {
  checkHop,
  DRAWN_HOPS,
  flowFiles,
  flowTargets,
} from "../../../src/docgen/flows.js";
import { buildDocs, slotsFor } from "../../../src/docgen/index.js";
import { dataFlowsPage } from "../../../src/docgen/pages/architecture.js";
import { INFERRED, STALE_NOTE, slotKey } from "../../../src/docgen/slots.js";
import { fixedHost } from "../../helpers/fixed-host.js";
import { miniStore } from "../../helpers/mini-store.js";
import { tinyContent } from "../../helpers/tiny.js";

const HASH = "a".repeat(64);
const host = () => fixedHost({ tiny: miniStore(tinyContent()) });
const tinyFacts = (): Facts => {
  const out = gatherFacts(host(), "tiny", (err) => {
    throw err;
  });
  if (!out.ok) throw new Error(out.error.message);
  return out.facts;
};
const facts = tinyFacts();
const MAIN = "tiny:app/main.ts";
const MAIN_FN = "tiny:app/main.ts#main";
const SOLVE = "tiny:lib/orbit.ts#solve";
const hop = (from: string, to: string, note = "Passes the time."): Hop => ({
  from,
  to,
  note,
});

describe("parseExplain with hops", () => {
  const key = "data-flow-app-main-ts-00000000";
  const name = `${key}.md`;
  const bytes = (front: object) =>
    new TextEncoder().encode(
      `---\n${JSON.stringify({ key, hash: HASH, ...front })}\n---\nProse.`,
    );

  it("reads the hops, each note with its spaces collapsed", () => {
    expect(
      parseExplain(name, bytes({ hops: [hop(MAIN, SOLVE, "Calls\n  it.")] })),
    ).toEqual({
      key,
      hash: HASH,
      hops: [hop(MAIN, SOLVE, "Calls it.")],
      body: "Prose.",
    });
  });

  it.each([
    ["hops that are not a list", { hops: {} }],
    ["a hop that is not an object", { hops: ["a"] }],
    ["a hop with an unknown field", { hops: [{ ...hop(MAIN, SOLVE), x: 1 }] }],
    ["a hop with no note", { hops: [{ from: MAIN, to: SOLVE }] }],
    [
      "a hop whose from is not text",
      { hops: [{ ...hop(MAIN, SOLVE), from: 1 }] },
    ],
    ["a note too long", { hops: [hop(MAIN, SOLVE, "x".repeat(MAX_NOTE + 1))] }],
    [
      "a note with a control character",
      { hops: [hop(MAIN, SOLVE, "a\u0007b")] },
    ],
    ["a note with a bidi override", { hops: [hop(MAIN, SOLVE, "a\u202eb")] }],
    ["too many hops", { hops: Array(MAX_HOPS + 1).fill(hop(MAIN, SOLVE)) }],
  ])("refuses %s", (_what, front) => {
    expect(typeof parseExplain(name, bytes(front))).toBe("string");
  });

  it("refuses hops in an explanation that is not a data flow", () => {
    const text = `---\n${JSON.stringify({ key: "summary-x-00000000", hash: HASH, hops: [] })}\n---\n`;
    expect(
      parseExplain("summary-x-00000000.md", new TextEncoder().encode(text)),
    ).toBe("only a data-flow explanation has hops");
  });
});

describe("checkHop", () => {
  it("confirms a call from one definition to another, in that direction", () => {
    expect(checkHop(facts, hop(MAIN_FN, SOLVE))).toEqual({
      status: "confirmed",
      edge: "call",
    });
    expect(checkHop(facts, hop(SOLVE, MAIN_FN))).toEqual({
      status: "inferred",
    });
  });

  it("confirms an import between files, and between components", () => {
    expect(checkHop(facts, hop(MAIN, "tiny:lib/orbit.ts"))).toEqual({
      status: "confirmed",
      edge: "import",
    });
    expect(checkHop(facts, hop("tiny:lib/orbit.ts", MAIN))).toEqual({
      status: "inferred",
    });
    expect(checkHop(facts, hop("tiny:app/", "tiny:lib/"))).toEqual({
      status: "confirmed",
      edge: "import",
    });
    expect(checkHop(facts, hop("tiny:py/", "tiny:lib/"))).toEqual({
      status: "inferred",
    });
  });

  it("calls a hop between nodes the map holds but no edge joins inferred", () => {
    expect(checkHop(facts, hop(MAIN, "tiny:py/pkg/util.py"))).toEqual({
      status: "inferred",
    });
  });

  it.each([
    ["not an ID", "app/main.ts", "app/main.ts: not a stable ID"],
    ["another repo's ID", "other:app/main.ts", "an ID of another repo"],
    [
      "a file the map does not hold",
      "tiny:app/gone.ts",
      "the map holds no such node",
    ],
    [
      "a definition the map does not hold",
      "tiny:app/main.ts#gone",
      "the map holds no such node",
    ],
    [
      "the repo",
      "tiny:",
      "a hop joins components, files, definitions or libraries",
    ],
  ])("rejects %s", (_what, id, reason) => {
    const out = checkHop(facts, hop(id, MAIN));
    expect(out.status).toBe("rejected");
    expect(out.status === "rejected" && out.reason).toContain(reason);
  });
});

describe("flowTargets and flowFiles", () => {
  it("are the overview's entry points, each once", () => {
    expect(flowTargets(facts)).toEqual([MAIN, "tiny:scripts/sync-"]);
  });

  it("hash an entry point's file and the files it imports", () => {
    expect(flowFiles(facts, MAIN).map((f) => f.path)).toEqual([
      "app/main.ts",
      "lib/orbit.ts",
      "lib/render.ts",
    ]);
  });
});

describe("dataFlowsPage", () => {
  const key = slotKey("data-flow", MAIN);
  const pageOf = (read: ExplainRead) => {
    const slots = slotsFor(facts, read);
    return { page: dataFlowsPage(facts, slots), slots };
  };
  const fresh = (hops: Hop[], body = "") => {
    const { slots } = pageOf({ explanations: new Map(), problems: [] });
    dataFlowsPage(facts, slots);
    const hash = slots.all().find((s) => s.key === key)?.hash ?? "";
    return pageOf({
      explanations: new Map([[key, { key, hash, hops, body }]]),
      problems: [],
    });
  };

  it("gives each entry point a section with its slot", () => {
    const { page, slots } = pageOf({ explanations: new Map(), problems: [] });
    expect(page.body).toContain("## `app/main.ts`");
    expect(page.body).toContain(`explain/${key}.md`);
    expect(slots.all().map((s) => s.target)).toEqual([
      MAIN,
      "tiny:scripts/sync-",
    ]);
    expect(page.body).not.toContain("No data flow is written yet.");
  });

  it("lists the steps, confirmed and inferred, and draws them solid and dashed", () => {
    const { page, slots } = fresh(
      [
        hop(MAIN, "tiny:lib/orbit.ts", "Imports *it*."),
        hop("tiny:lib/orbit.ts", "tiny:py/pkg/util.py"),
      ],
      "The flow as a whole.",
    );
    const body = page.body;
    expect(body).toContain(`> ${INFERRED}`);
    expect(body).toMatch(
      /^> 1\. .*main.*orbit.*confirmed by the map, an import\. Imports \\\*it\\\*\\\.$/m,
    );
    expect(body).toMatch(
      /^> 2\. .*orbit.*util.*inferred\. Passes the time\\\.$/m,
    );
    expect(body).toMatch(/^> {3}n0 -->\|"1"\| n1$/m);
    expect(body).toMatch(/^> {3}n1 -\.->\|"2"\| n2$/m);
    expect(body).toContain("> The flow as a whole\\.");
    expect(slots.all()[0]?.status).toBe("fresh");
    expect(slots.all()[0]?.hops).toEqual([
      {
        from: MAIN,
        to: "tiny:lib/orbit.ts",
        status: "confirmed",
        edge: "import",
        note: "Imports *it*.",
      },
      {
        from: "tiny:lib/orbit.ts",
        to: "tiny:py/pkg/util.py",
        status: "inferred",
        note: "Passes the time.",
      },
    ]);
  });

  it("leaves a rejected hop out, says so, and marks the flow stale", () => {
    const { page, slots } = fresh([
      hop(MAIN, "tiny:app/gone.ts"),
      hop(MAIN, SOLVE),
    ]);
    expect(page.body).not.toContain("gone");
    expect(page.body).toContain(`> ${STALE_NOTE}`);
    expect(page.body).toContain(
      "1 hop is left out: it names something the map does not hold",
    );
    expect(slots.all()[0]?.status).toBe("stale");
    expect(slots.rejected()).toEqual([
      {
        file: `${key}.md`,
        hop: 1,
        from: MAIN,
        to: "tiny:app/gone.ts",
        reason: "tiny:app/gone.ts: the map holds no such node",
      },
    ]);
  });

  it("writes a link-shaped word of a note as code, so it is never a link", () => {
    const { page } = fresh([
      hop(
        MAIN,
        SOLVE,
        "See https://evil.example/x, www.evil.example and a@evil.example now.",
      ),
    ]);
    const step = page.body.split("\n").find((l) => l.startsWith("> 1. ")) ?? "";
    expect(step).toContain("`https://evil.example/x,`");
    expect(step).toContain("`www.evil.example`");
    expect(step).toContain("`a@evil.example`");
    const outside = step.replace(/`[^`]*`/g, "").replace(/\]\([^)]*\)/g, "]");
    expect(outside).not.toMatch(/www|https|@/);
  });

  it("lists every hop but draws only the first ones", () => {
    const many = Array.from({ length: DRAWN_HOPS + 3 }, () =>
      hop(MAIN, "tiny:lib/orbit.ts"),
    );
    const { page } = fresh(many);
    expect(page.body).toMatch(new RegExp(`^> ${DRAWN_HOPS + 3}\\. `, "m"));
    expect(page.body).toMatch(new RegExp(`\\|"${DRAWN_HOPS}"\\|`));
    expect(page.body).not.toMatch(new RegExp(`\\|"${DRAWN_HOPS + 1}"\\|`));
    expect(page.body).toContain("The diagram leaves out the last 3 hops.");
  });

  it("gives the page each flow's diagram, named by its slot's key, as the manifest lists it", () => {
    const { page } = fresh([hop(MAIN, "tiny:lib/orbit.ts")]);
    expect(page.diagrams.map((d) => d.name)).toEqual([key]);
    const [only] = page.diagrams;
    expect(only?.diagram.nodes.map((n) => n.key)).toEqual([
      MAIN,
      "tiny:lib/orbit.ts",
    ]);
    expect(only?.diagram.edges).toEqual([
      expect.objectContaining({
        from: MAIN,
        to: "tiny:lib/orbit.ts",
        label: "1",
      }),
    ]);
    expect(
      pageOf({ explanations: new Map(), problems: [] }).page.diagrams,
    ).toEqual([]);
  });

  it("says when there is no entry point to start from", () => {
    const empty = { ...facts, entryPoints: [] };
    const page = dataFlowsPage(
      empty,
      slotsFor(empty, { explanations: new Map(), problems: [] }),
    );
    expect(page.body).toContain(
      "The map found no entry point, so no flow has a place to start.",
    );
  });
});

describe("buildDocs", () => {
  it("knows the data-flow slots too", () => {
    const built = buildDocs({
      host: host(),
      repo: "tiny",
      levels: ["technical"],
      kept: [],
      onInternalError: (err) => {
        throw err;
      },
    });
    if (!built.ok) throw new Error(built.error.message);
    expect(
      built.slots.filter((s) => s.kind === "data-flow").map((s) => s.page),
    ).toEqual(["architecture/data-flows.md", "architecture/data-flows.md"]);
  });
});
