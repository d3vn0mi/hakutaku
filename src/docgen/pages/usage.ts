// The usage guide: how the code is started. Every entry point the map found, development scripts
// included, under the manifest that launches it, with that manifest's line and the first test
// that calls into it, both as the map stores them and only when the page may quote source.
import { comparePaths } from "../../model/index.js";
import { sourceLines } from "../../query/source.js";
import type { DefInfo } from "../../query/store-index.js";
import { noSnippets, testExample } from "../calls.js";
import { code, codeBlock } from "../escape.js";
import type { Facts, LaunchFacts } from "../facts.js";
import { lines, type Page } from "../page.js";
import { kindText } from "./architecture.js";

// The language of a manifest's code block, by its file name; none for any other.
const MANIFEST_LANG: ReadonlyArray<[RegExp, string]> = [
  [/\.json$/, "json"],
  [/\.toml$/, "toml"],
  [/\.ya?ml$/, "yaml"],
  [/\.(service|timer|socket)$/, "ini"],
  [/(^|\/)Dockerfile$/, "dockerfile"],
];

export function usagePage(facts: Facts): Page {
  const off = noSnippets(facts);
  const groups = new Map<string, LaunchFacts[]>();
  for (const launch of facts.launches) {
    const group = groups.get(launch.via);
    if (group === undefined) groups.set(launch.via, [launch]);
    else group.push(launch);
  }
  const sections = [...groups].flatMap(([via, launches]) => [
    "",
    `## ${code(via)}`,
    ...launches.flatMap((launch) => launchLines(facts, launch, off === null)),
  ]);
  const body = lines(
    "# Usage guide",
    "",
    "How the code is started: every entry point the map found, development scripts included, under the manifest that launches it, with the manifest's line and a test that calls into it.",
    ...(facts.launches.length === 0
      ? ["", "The map found no entry point."]
      : [
          ...(off === null ? [] : ["", `Source lines are left out: ${off}.`]),
          ...sections,
        ]),
  );
  return { path: "usage/README.md", title: "Usage guide", body, diagrams: [] };
}

function launchLines(
  facts: Facts,
  launch: LaunchFacts,
  quote: boolean,
): string[] {
  const starts =
    launch.qualname === null
      ? code(launch.file)
      : `${code(launch.qualname)} in ${code(launch.file)}`;
  const out = [
    "",
    `### ${code(launch.name)}: ${kindText(launch.kind)}`,
    "",
    `Line ${launch.line} starts ${starts}.`,
  ];
  if (!quote) return out;
  // a route is its own manifest from line 1, which says nothing about how it starts
  const manifest = facts.ix.files.get(launch.viaId);
  const line =
    manifest?.hasSource === true && launch.kind !== "route"
      ? sourceLines(facts.store, launch.viaId)?.[launch.line - 1]
      : undefined;
  if (line !== undefined) {
    out.push("", codeBlock(line, langOf(launch.via)));
  }
  const example = firstExample(facts, launch);
  out.push(
    "",
    example === null
      ? "No test in the map calls into it."
      : [
          `Exercised by ${code(example.file.path)} at line ${example.line}:`,
          "",
          codeBlock(example.lines, example.file.lang ?? ""),
        ].join("\n"),
  );
  return out;
}

// The first test example of the definition the manifest names, or, for a file, of its
// definitions, the most used first.
function firstExample(facts: Facts, launch: LaunchFacts) {
  const { ix } = facts;
  const file = ix.fileByPath.get(launch.file);
  if (file === undefined) return null;
  const defs: DefInfo[] = (ix.defsByFile.get(file.id) ?? [])
    .filter((d) =>
      launch.qualname === null
        ? d.kind !== "module"
        : d.qualname === launch.qualname,
    )
    .sort(
      (a, b) =>
        b.usedByFiles - a.usedByFiles ||
        a.startLine - b.startLine ||
        comparePaths(a.qualname, b.qualname) ||
        a.ordinal - b.ordinal,
    );
  for (const def of defs) {
    const example = testExample(facts, def);
    if (example !== null) return example;
  }
  return null;
}

function langOf(path: string): string {
  for (const [pattern, lang] of MANIFEST_LANG) {
    if (pattern.test(path)) return lang;
  }
  return "";
}
