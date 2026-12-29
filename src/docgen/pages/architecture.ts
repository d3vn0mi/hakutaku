// The architecture level: for leads, clients and reviewers. After reading it they know the parts
// of the system, how the parts depend on each other, where it starts, where data moves, and where
// it is fragile.
import { formatId, type Id, type Lang, parseId } from "../../model/index.js";
import {
  blindSpots,
  compilerTier,
  displayLang,
  importBlindSpots,
  LANG_DISPLAY,
  referenceBlindSpots,
  searchBlindSpots,
} from "../../query/tiers.js";
import { CORE_SHARE, HOTSPOT_MARK } from "../../tools/limits.js";
import { cellCode, code, text } from "../escape.js";
import type { Facts } from "../facts.js";
import { flowFiles, flowTargets } from "../flows.js";
import { flowchart } from "../mermaid.js";
import { count, lines, type Page, table } from "../page.js";
import { type Slots, slotKey } from "../slots.js";

export function overviewPage(facts: Facts, slots: Slots): Page {
  const { tallies, components, dependsOn } = facts;
  // The diagram draws the components most imports touch, so the strongest dependencies show;
  // ties keep the components' own order, by rank.
  const weight = new Map<string, number>();
  for (const d of dependsOn) {
    weight.set(d.from, (weight.get(d.from) ?? 0) + d.imports);
    weight.set(d.to, (weight.get(d.to) ?? 0) + d.imports);
  }
  const byWeight = components
    .map((c, i) => ({ c, i, w: weight.get(c.path) ?? 0 }))
    .sort((a, b) => b.w - a.w || a.i - b.i)
    .map(({ c }) => c);
  // nodes are keyed by stable ID, which the manifest gives; the diagram shows only labels
  const idOf = (path: string): Id =>
    formatId({ kind: "directory", repo: facts.repo, path });
  const diagram = flowchart({
    nodes: byWeight.map((c) => ({ key: c.id, label: c.path })),
    edges: dependsOn.map((d) => ({
      from: idOf(d.from),
      to: idOf(d.to),
      label: String(d.imports),
    })),
  });
  const languages = tallies.languages
    .map(([lang, n]) => `${displayLang(lang)} ${n}`)
    .join(", ");
  const drawn =
    diagram.leftOut === 0
      ? "Every component is drawn."
      : `${diagram.nodes.length} of ${components.length} components are drawn: those the most imports between components touch. ${count(diagram.leftOut, "component")} left out of the diagram; every one is listed below.`;
  const body = lines(
    "# Architecture overview",
    "",
    `${code(facts.repo)} holds ${count(tallies.files, "production file")} and ${count(tallies.tests, "test file")}, ${count(tallies.lines, "line")} in all, in ${count(components.length, "component")}.${languages === "" ? "" : ` Files by language: ${languages}.`}`,
    "",
    "## Summary",
    "",
    // the summary covers the system as a whole; its source is the core set, so it goes stale
    // when the files the rest depends on change, not on every commit
    slots.render(
      "architecture/overview.md",
      "summary",
      `${facts.repo}:`,
      tallies.core,
      2,
    ),
    "## Components and how they depend on each other",
    "",
    "An arrow is a component whose production files import another's; its label counts the imports.",
    "",
    diagram.block,
    "",
    drawn,
    "",
    ...table(
      ["Component", "Files", "Tests", "Core files", "Entry points", "Lines"],
      components.map((c) => [
        cellCode(c.path),
        String(c.files),
        String(c.tests),
        String(c.coreFiles),
        String(c.entryPoints),
        String(c.lines),
      ]),
    ),
    "",
    "## Imports between components",
    "",
    dependsOn.length === 0
      ? "No production file imports a file of another component."
      : table(
          ["From", "To", "Imports"],
          dependsOn.map((d) => [
            cellCode(d.from),
            cellCode(d.to),
            String(d.imports),
          ]),
        ),
    "",
    "## The core set",
    "",
    `The core set is the ${count(tallies.core.length, "production file")}, of ${tallies.files}, that together carry at least ${CORE_SHARE * 100}% of the import graph's PageRank: the files the rest of the code depends on most. By dependents rank:`,
    "",
    tallies.core.length === 0
      ? "The map ranks no production file."
      : table(
          ["Rank", "File", "Imported by"],
          tallies.core.map((f) => [
            String(f.rank),
            cellCode(f.path),
            String(f.fanIn),
          ]),
        ),
  );
  return {
    path: "architecture/overview.md",
    title: "Architecture overview",
    body,
    diagrams: [{ name: "components", diagram }],
  };
}

// What each kind of entry point is, in a few words. A kind not listed here is shown by its name.
const ENTRY_KIND: Readonly<Record<string, string>> = Object.freeze({
  bin: "command installed by the package",
  script: "package script",
  "dev-script": "development script",
  unit: "service unit",
  "console-script": "Python console script",
  container: "container entry point",
  procfile: "Procfile process",
  ci: "CI job",
  plugin: "plugin entry point",
  executable: "executable file with a shebang",
  "main-guard": "Python main guard",
  route: "web route",
});

export const kindText = (kind: string): string =>
  Object.hasOwn(ENTRY_KIND, kind) ? ENTRY_KIND[kind] : text(kind);

export function entryPointsPage(facts: Facts): Page {
  const { entryPoints } = facts;
  const body = lines(
    "# Entry points",
    "",
    "Where the system starts: each file or definition a manifest launches, what kind of entry point it is, and the manifest line that launches it. Development scripts are not counted.",
    "",
    entryPoints.length === 0
      ? "The map found no entry point."
      : [
          `The map found ${count(entryPoints.length, "entry point")}, the most depended-on first:`,
          "",
          ...table(
            ["Entry point", "Kind", "What it is", "Launched by"],
            entryPoints.map((e) => [
              e.qualname === null
                ? cellCode(e.file)
                : `${cellCode(e.qualname)} in ${cellCode(e.file)}`,
              cellCode(e.kind),
              kindText(e.kind),
              `${cellCode(e.via)} line ${e.line}`,
            ]),
          ),
        ],
  );
  return {
    path: "architecture/entry-points.md",
    title: "Entry points",
    body,
    diagrams: [],
  };
}

// The path an ID names, or the ID itself when it names none.
function shown(id: Id): string {
  const ref = parseId(id);
  return ref !== null && "path" in ref ? ref.path : id;
}

// A chain of imports as a numbered list, one import a line.
function chainLines(
  chain: ReadonlyArray<{ from: Id; to: Id; line: number }>,
): string[] {
  return chain.map(
    (step, k) =>
      `${k + 1}. ${code(shown(step.from))} imports ${code(shown(step.to))} at its line ${step.line}`,
  );
}

export function qualityPage(facts: Facts): Page {
  const cycles = facts.findings.filter((f) => f.kind === "cycle");
  const broken = facts.findings.filter((f) => f.kind === "violation");
  const hot = facts.tallies.hot;
  const cycleSection = (): string[] =>
    cycles.length === 0
      ? ["The map holds no import cycle."]
      : [
          `${count(cycles.length, "import cycle")}. A cycle is a set of files that import each other, so none of them can change or be tested alone. Each is listed with the shortest chain of imports that closes it.`,
          ...cycles.flatMap((f, k) => [
            "",
            `### Cycle ${k + 1} (${text(f.severity)})`,
            "",
            `Files: ${(f.files ?? []).map((id) => code(shown(id))).join(", ")}.`,
            "",
            ...chainLines(f.chain),
          ]),
        ];
  const brokenSection = (): string[] =>
    broken.length === 0
      ? [
          facts.rulesRead
            ? "No import breaks a rule of the rules file."
            : "The build read no rules file, so no rule was checked.",
        ]
      : [
          `${count(broken.length, "import breaks", "imports break")} a rule of the rules file. Each is listed with the chain of imports that breaks it.`,
          ...broken.flatMap((f, k) => [
            "",
            `### ${k + 1}. Rule ${code(f.rule ?? "")} (${text(f.severity)})`,
            "",
            `${code(shown(f.from ?? f.id))} reaches ${code(shown(f.to ?? ""))}:`,
            "",
            ...chainLines(f.chain),
          ]),
        ];
  const hotSection = (): string[] =>
    hot.length === 0
      ? [`No production file scores ${HOTSPOT_MARK} or more.`]
      : [
          `A hotspot is a file the rest of the code depends on that also changes often. Its score, from 0 to 1, crosses the file's PageRank in the import graph with its commits in the 90 days before the mapped commit; 1 is the repo's top hotspot. ${count(hot.length, "production file scores", "production files score")} ${HOTSPOT_MARK} or more:`,
          "",
          ...table(
            ["File", "Hotspot", "Commits in 90 days", "Rank"],
            hot.map((f) => [
              cellCode(f.path),
              String(f.hotspot ?? 0),
              String(f.churn),
              f.rank === null ? "none" : String(f.rank),
            ]),
          ),
        ];
  const body = lines(
    "# Quality",
    "",
    "Where the code is fragile, as the map sees it: import cycles, imports that break a declared rule, and hotspots.",
    "",
    "## Import cycles",
    "",
    cycleSection(),
    "",
    "## Broken rules",
    "",
    brokenSection(),
    "",
    "## Hotspots",
    "",
    hotSection(),
  );
  return {
    path: "architecture/quality.md",
    title: "Quality",
    body,
    diagrams: [],
  };
}

export function limitsPage(facts: Facts): Page {
  const { store, tallies } = facts;
  // The lines that hold across the map: those of a text search, and those more than one
  // language's lists carry, which are counts over the whole map, such as the shadowed Python
  // modules. Each is written once, at the end. A line another line extends is left out.
  const langs = tallies.languages.map(([lang]) => lang as Lang);
  const perLang = langs.map((lang) => ({
    lang,
    lines: unique([
      ...blindSpots(store, lang, { fileTarget: true }),
      ...referenceBlindSpots(store, lang),
      ...importBlindSpots(store, lang),
    ]),
  }));
  const seen = new Map<string, number>();
  for (const p of perLang) {
    for (const l of p.lines) seen.set(l, (seen.get(l) ?? 0) + 1);
  }
  const shared = new Set([...seen].filter(([, n]) => n > 1).map(([l]) => l));
  const across = longest(
    unique([
      ...searchBlindSpots(store),
      ...perLang.flatMap((p) => p.lines.filter((l) => shared.has(l))),
    ]),
  );
  const bullets = (ls: readonly string[]) => ls.map((l) => `- ${text(l)}`);
  const sections = perLang.flatMap(({ lang, lines: ls }, k) => {
    const tier = compilerTier(store, lang);
    const name = displayLang(lang);
    const own = ls.filter((l) => !shared.has(l));
    const n = tallies.languages[k][1];
    return [
      "",
      `## ${text(name)}`,
      "",
      `${count(n, "file")}, production and tests.${tier.ran ? ` A compiler ran for ${text(name)} in this build.` : compiled(lang) ? "" : ` hakutaku has no compiler tier for ${text(name)}.`}`,
      "",
      own.length === 0
        ? "The map holds no gap of its own for this language."
        : bullets(own),
    ];
  });
  const body = lines(
    "# Limits",
    "",
    "What the map cannot see, so what these pages cannot say. Callers bound by a compiler exist only for TypeScript, JavaScript and Python; for any other language the map holds each file's lines and history, and what its section below says. The lines below are the ones hakutaku's answers carry for this map.",
    ...sections,
    "",
    "## Across the map",
    "",
    across.length === 0 ? "Nothing else is left out." : bullets(across),
  );
  return {
    path: "architecture/limits.md",
    title: "Limits",
    body,
    diagrams: [],
  };
}

// The languages a compiler tier covers; for the others, compilerTier says only that there is none.
const compiled = (lang: Lang): boolean => Object.hasOwn(LANG_DISPLAY, lang);

function unique(ls: readonly string[]): string[] {
  return [...new Set(ls)];
}

// The lines no other line starts with and goes on from, such as a count that a longer line gives
// with more to say.
function longest(ls: readonly string[]): string[] {
  return ls.filter((l) => !ls.some((m) => m !== l && m.startsWith(l)));
}

export function dataFlowsPage(facts: Facts, slots: Slots): Page {
  const page = "architecture/data-flows.md";
  const targets = flowTargets(facts);
  const body = lines(
    "# Data flows",
    "",
    "> **Inferred.** Everything on this page was written by a model from the code, not read from the map. Each flow's steps are checked against the map and marked confirmed or inferred, but the flow as a whole is the model's reading: check it before relying on it.",
    "",
    targets.length === 0
      ? "The map found no entry point, so no flow has a place to start."
      : [
          "One flow for each entry point the overview lists: how data moves from where the system starts. A solid arrow is a step the map confirms with an edge; a dashed one is a step only the model saw.",
          "",
          ...targets.flatMap((target) => {
            const entry = facts.entryPoints.find((e) => e.id === target);
            if (entry === undefined) throw new RangeError(`no entry ${target}`);
            return [
              `## ${code(target.slice(target.indexOf(":") + 1))}`,
              "",
              `A ${kindText(entry.kind)}, launched by ${code(entry.via)} at its line ${entry.line}.`,
              "",
              ...slots.render(
                page,
                "data-flow",
                target,
                flowFiles(facts, target),
                2,
              ),
            ];
          }),
        ],
  );
  // each flow's diagram, named by its slot's key, as the manifest's slots name it
  const diagrams = targets.flatMap((target) => {
    const diagram = slots.diagramOf("data-flow", target);
    return diagram === undefined
      ? []
      : [{ name: slotKey("data-flow", target), diagram }];
  });
  return { path: page, title: "Data flows", body, diagrams };
}
