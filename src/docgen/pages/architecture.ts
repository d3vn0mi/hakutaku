// The architecture level: for leads, clients and reviewers. After reading it they know the parts
// of the system, how the parts depend on each other, where it starts, where data moves, and where
// it is fragile.
import { displayLang } from "../../query/tiers.js";
import { CORE_SHARE } from "../../tools/limits.js";
import { cellCode, code } from "../escape.js";
import type { Facts } from "../facts.js";
import { flowchart } from "../mermaid.js";
import { count, lines, type Page, table } from "../page.js";

export function overviewPage(facts: Facts): Page {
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
  const diagram = flowchart({
    nodes: byWeight.map((c) => ({ key: c.path, label: c.path })),
    edges: dependsOn.map((d) => ({
      from: d.from,
      to: d.to,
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
