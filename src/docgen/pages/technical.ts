// The technical level: for the engineers who work on the code. One page per component: its
// files, its neighbourhood, its entry points, its most used definitions with their callers and
// callees, and examples from the tests that call its core definitions.
import { comparePaths, MODULE_QUALNAME, parseId } from "../../model/index.js";
import { queryCallers } from "../../query/callers.js";
import { calleesOf, strongest } from "../../query/calls.js";
import type { QueryCtx } from "../../query/ctx.js";
import { sourceLines } from "../../query/source.js";
import type { DefInfo, FileInfo } from "../../query/store-index.js";
import type { CallersAnswer } from "../../tools/index.js";
import { cellCode, code, codeBlock, linkBetween, text } from "../escape.js";
import type { ComponentFacts, Facts } from "../facts.js";
import { flowchart } from "../mermaid.js";
import { count, lines, type Page, table } from "../page.js";
import { slugs } from "../slug.js";

// The definitions a page details, the callers and callees each names, and the examples a page
// shows; the lines an example shows before and after its call.
const TOP_DEFS = 8;
const STRONGEST = 3;
const EXAMPLES = 3;
const BEFORE = 2;
const AFTER = 4;

// code_callers' defaults: bound and scoped calls, direct, tests included.
const CALLER_ARGS = {
  labels: ["bound", "scoped"],
  scope: "direct",
  include_tests: true,
  depth: 1,
  limit: 200,
} as const;

// Every component's page, in the overview's order of components.
export function componentPages(facts: Facts): Page[] {
  const names = slugs(facts.components.map((c) => c.path));
  const pathOf = (component: string): string =>
    `technical/${names.get(component)}/README.md`;
  const callers = new Map<number, CallersAnswer>();
  const callersOf = (def: DefInfo): CallersAnswer => {
    let answer = callers.get(def.id);
    if (answer === undefined) {
      answer = callersAnswer(facts, def);
      callers.set(def.id, answer);
    }
    return answer;
  };
  return facts.components.map((c) =>
    componentPage(facts, c, pathOf, callersOf),
  );
}

function componentPage(
  facts: Facts,
  c: ComponentFacts,
  pathOf: (component: string) => string,
  callersOf: (def: DefInfo) => CallersAnswer,
): Page {
  const { ix } = facts;
  const info = ix.componentByPath.get(c.path);
  if (info === undefined) throw new RangeError(`no component ${c.path}`);
  const own = [...ix.files.values()].filter((f) => f.componentId === info.id);
  const production = own.filter((f) => f.production).sort(ix.compareFiles);
  const tests = own
    .filter((f) => f.test)
    .sort((a, b) => comparePaths(a.path, b.path));
  const path = pathOf(c.path);
  const defs = production
    .flatMap((f) => (ix.defsByFile.get(f.id) ?? []).map((d) => ({ d, f })))
    .filter(({ d }) => d.kind !== "module")
    .sort(
      (a, b) =>
        b.d.usedByFiles - a.d.usedByFiles ||
        comparePaths(a.f.path, b.f.path) ||
        a.d.startLine - b.d.startLine ||
        comparePaths(a.d.qualname, b.d.qualname) ||
        a.d.ordinal - b.d.ordinal,
    );
  const near = neighbourhood(facts, c, path, pathOf);
  const body = lines(
    `# Component ${code(c.path)}`,
    "",
    `${code(c.path)} holds ${count(c.files, "production file")} and ${count(c.tests, "test file")}, ${count(c.lines, "line")} in all. ${c.coreFiles === 0 ? "None of its files is" : count(c.coreFiles, "of its files is", "of its files are")} in the core set, and ${c.entryPoints === 0 ? "none is an entry point" : count(c.entryPoints, "is an entry point", "are entry points")}.`,
    "",
    "## Neighbourhood",
    "",
    near.body,
    "",
    "## Files",
    "",
    production.length === 0
      ? "It holds no production file."
      : [
          "Production files, the most depended-on first:",
          "",
          ...table(
            ["File", "Lines", "Rank", "Imported by", "Core"],
            production.map((f) => [
              cellCode(f.path),
              String(f.lines),
              f.rank === null ? "none" : String(f.rank),
              String(f.fanIn),
              f.core ? "yes" : "no",
            ]),
          ),
        ],
    "",
    tests.length === 0
      ? "It holds no test file."
      : [
          "Test files:",
          "",
          ...table(
            ["File", "Lines"],
            tests.map((f) => [cellCode(f.path), String(f.lines)]),
          ),
        ],
    "",
    "## Entry points",
    "",
    entryPointLines(facts, info.id),
    "",
    "## Definitions",
    "",
    definitionLines(facts, defs, callersOf),
    "",
    "## Examples",
    "",
    exampleLines(facts, defs, callersOf),
  );
  return {
    path,
    title: `Component ${c.path}`,
    body,
    diagrams: [{ name: "neighbourhood", diagram: near.diagram }],
  };
}

// The component and the components its production files import or are imported by, the
// component first so the cap never drops it, then by the imports between them.
function neighbourhood(
  facts: Facts,
  c: ComponentFacts,
  path: string,
  pathOf: (component: string) => string,
) {
  const out = facts.dependsOn.filter((d) => d.from === c.path);
  const into = facts.dependsOn.filter((d) => d.to === c.path);
  const weight = new Map<string, number>();
  for (const d of [...out, ...into]) {
    const other = d.from === c.path ? d.to : d.from;
    weight.set(other, (weight.get(other) ?? 0) + d.imports);
  }
  const rank = new Map(facts.components.map((x, i) => [x.path, i]));
  const others = [...weight]
    .sort(
      ([a, wa], [b, wb]) => wb - wa || (rank.get(a) ?? 0) - (rank.get(b) ?? 0),
    )
    .map(([p]) => p);
  const diagram = flowchart({
    nodes: [c.path, ...others].map((p) => ({ key: p, label: p })),
    edges: [...out, ...into].map((d) => ({
      from: d.from,
      to: d.to,
      label: String(d.imports),
    })),
  });
  const link = (other: string) => linkBetween(other, path, pathOf(other));
  const body = lines(
    others.length === 0
      ? "No production file of another component imports its files, or is imported by them."
      : [
          "An arrow is a component whose production files import another's; its label counts the imports.",
          "",
          diagram.block,
          "",
          diagram.leftOut === 0
            ? `Every one of its ${count(others.length, "neighbour")} is drawn.`
            : `${diagram.nodes.length - 1} of its ${count(others.length, "neighbour")} are drawn: those with the most imports between them. ${count(diagram.leftOut, "neighbour")} left out of the diagram; every one is listed below.`,
          "",
          ...(out.length === 0
            ? ["Its production files import no other component's files."]
            : table(
                ["It imports from", "Imports"],
                out.map((d) => [link(d.to), String(d.imports)]),
              )),
          "",
          ...(into.length === 0
            ? ["No other component's production files import its files."]
            : table(
                ["Imported by", "Imports"],
                into.map((d) => [link(d.from), String(d.imports)]),
              )),
        ],
  );
  return { body: body.replace(/\n$/, ""), diagram };
}

function entryPointLines(facts: Facts, componentId: number): string[] {
  const { ix } = facts;
  const mine = facts.entryPoints.filter(
    (e) => ix.fileByPath.get(e.file)?.componentId === componentId,
  );
  if (mine.length === 0) return ["None of its files is an entry point."];
  return table(
    ["Entry point", "Kind", "Launched by"],
    mine.map((e) => [
      e.qualname === null
        ? cellCode(e.file)
        : `${cellCode(e.qualname)} in ${cellCode(e.file)}`,
      cellCode(e.kind),
      `${cellCode(e.via)} line ${e.line}`,
    ]),
  );
}

type Placed = { d: DefInfo; f: FileInfo };

function definitionLines(
  facts: Facts,
  defs: readonly Placed[],
  callersOf: (def: DefInfo) => CallersAnswer,
): string[] {
  if (defs.length === 0) return ["The map holds no definition in its files."];
  const top = defs.slice(0, TOP_DEFS);
  return [
    `${defs.length <= TOP_DEFS ? `Its ${count(defs.length, "definition")}` : `The ${TOP_DEFS} most used of its ${defs.length} definitions`}, the most used first. Callers are counted as \`code_callers\` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.`,
    ...top.flatMap(({ d, f }) => [
      "",
      `### ${code(d.qualname)}`,
      "",
      `A ${text(d.kind)} in ${code(f.path)} at line ${d.startLine}, used by ${count(d.usedByFiles, "other production file")}.`,
      "",
      ...(d.kind === "type" || d.kind === "constant"
        ? [
            `- A ${text(d.kind)} is used, not called: \`code_references\` lists its uses.`,
          ]
        : [`- ${callerLine(callersOf(d))}`, `- ${calleeLine(facts, d)}`]),
    ]),
  ];
}

function callerLine(answer: CallersAnswer): string {
  const { counts } = answer;
  if (counts.callers === 0)
    return "The map holds no bound or scoped call to it.";
  const best = answer.callers
    .map((caller, i) => ({
      caller,
      i,
      label: caller.sites.map((s) => s.label).reduce((a, b) => strongest(a, b)),
    }))
    .sort((a, b) => order(a.label) - order(b.label) || a.i - b.i)
    .slice(0, STRONGEST)
    .map(({ caller, label }) => `${defName(caller.id)} (${text(label)})`);
  return `Called at ${count(counts.sites, "site")} from ${count(counts.callers, "definition")} in ${count(counts.files, "file")}: ${counts.bound} bound, ${counts.scoped} scoped. The strongest: ${best.join(", ")}${more(counts.callers, best.length)}.`;
}

function calleeLine(facts: Facts, d: DefInfo): string {
  const links = calleesOf(facts.store, d.id);
  if (links.length === 0) return "It calls no definition the map binds.";
  const byCallee = new Map<
    number,
    { label: "bound" | "scoped" | "unscoped"; i: number }
  >();
  links.forEach((link, i) => {
    const held = byCallee.get(link.calleeDefId);
    if (held === undefined)
      byCallee.set(link.calleeDefId, { label: link.label, i });
    else held.label = strongest(held.label, link.label) as typeof held.label;
  });
  const best = [...byCallee]
    .sort(([, a], [, b]) => order(a.label) - order(b.label) || a.i - b.i)
    .slice(0, STRONGEST)
    .map(
      ([defId, { label }]) =>
        `${defName(facts.ix.idOfDef(defId))} (${text(label)})`,
    );
  return `Calls ${count(byCallee.size, "definition")} at ${count(links.length, "site")}: ${best.join(", ")}${more(byCallee.size, best.length)}.`;
}

const order = (label: string): number =>
  label === "bound" ? 0 : label === "scoped" ? 1 : 2;

const more = (total: number, shown: number): string =>
  total > shown ? `, and ${total - shown} more` : "";

// A definition by its name and file, or a file's top level.
function defName(id: string): string {
  const ref = parseId(id);
  if (ref === null || ref.kind !== "definition") return code(id);
  if (ref.qualname === MODULE_QUALNAME)
    return `the top level of ${code(ref.path)}`;
  return `${code(ref.qualname)} in ${code(ref.path)}`;
}

function callersAnswer(facts: Facts, def: DefInfo): CallersAnswer {
  const ctx: QueryCtx = {
    repo: facts.repo,
    builtCommit: facts.builtCommit,
    stale: false,
    snippets: false,
  };
  const out = queryCallers(
    facts.store,
    {
      repo: facts.repo,
      symbol: facts.ix.idOfDef(def.id),
      ...CALLER_ARGS,
      labels: [...CALLER_ARGS.labels],
    },
    ctx,
  );
  if (!out.ok) throw new Error(`code_callers failed: ${out.error.message}`);
  return out.answer;
}

// For each core definition, in the order the page lists definitions, the first test that calls
// it, with the lines around the call as the map stores them.
function exampleLines(
  facts: Facts,
  defs: readonly Placed[],
  callersOf: (def: DefInfo) => CallersAnswer,
): string[] {
  if (facts.store.meta.noSource) {
    return ["Examples are left out: the map stores no source text."];
  }
  if (!facts.snippets) {
    return ["Examples are left out: snippets are off for this repo."];
  }
  const { ix, store } = facts;
  const out: string[] = [];
  let shown = 0;
  for (const { d } of defs) {
    if (shown === EXAMPLES) break;
    if (!(ix.files.get(d.fileId)?.core ?? false)) continue;
    for (const caller of callersOf(d).callers) {
      if (!caller.test) continue;
      const ref = parseId(caller.file);
      const file =
        ref !== null && ref.kind === "file"
          ? ix.fileByPath.get(ref.path)
          : undefined;
      const site = caller.sites[0];
      if (file === undefined || !file.hasSource || site === undefined) continue;
      const source = sourceLines(store, file.id);
      if (source === null || site.line > source.length) continue;
      const from = Math.max(1, site.line - BEFORE);
      const to = Math.min(source.length, site.line + AFTER);
      out.push(
        "",
        `### ${code(d.qualname)}, called in ${code(file.path)} at line ${site.line}`,
        "",
        codeBlock(source.slice(from - 1, to).join("\n"), file.lang ?? ""),
      );
      shown += 1;
      break;
    }
  }
  if (shown === 0)
    return ["No test in the map calls a definition of its core files."];
  return [
    "Lines from the tests that call its core definitions, as the map stores them, secrets redacted:",
    ...out,
  ];
}
