// Mermaid diagrams for the docs. A diagram draws at most DIAGRAM_CAP nodes, the first ones given
// (callers give them ranked), with only the edges between drawn nodes, and says how many nodes it
// left out. Node ids are n0, n1, … in drawing order, never repository text; labels are quoted with
// every character a label could break on written as an entity, so no repository text decides the
// diagram's structure.
import { mermaidLabel } from "./escape.js";

export const DIAGRAM_CAP = 12;

export interface DiagramNode {
  key: string; // what the node stands for, such as a stable ID; never written into the diagram
  label: string;
}

export interface DiagramEdge {
  from: string; // node keys
  to: string;
  label?: string;
  style?: "solid" | "dashed";
}

export interface Graph {
  nodes: readonly DiagramNode[];
  edges: readonly DiagramEdge[];
}

// A drawn diagram: its Markdown block, what it drew, and how many nodes it left out.
export interface Diagram {
  block: string;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  leftOut: number;
}

export function flowchart(
  graph: Graph,
  direction: "LR" | "TB" = "LR",
  cap: number = DIAGRAM_CAP,
): Diagram {
  const seen = new Set<string>();
  const unique = graph.nodes.filter((n) => {
    if (seen.has(n.key)) return false;
    seen.add(n.key);
    return true;
  });
  const nodes = unique.slice(0, cap);
  const drawn = new Set(nodes.map((n) => n.key));
  const edges = graph.edges.filter((e) => drawn.has(e.from) && drawn.has(e.to));
  const ids = new Map(nodes.map((n, i) => [n.key, `n${i}`]));
  const idOf = (key: string): string => {
    const id = ids.get(key);
    if (id === undefined) throw new RangeError("an edge names an unknown node");
    return id;
  };
  const lines = ["```mermaid", `flowchart ${direction}`];
  for (const n of nodes)
    lines.push(`  ${idOf(n.key)}[${mermaidLabel(n.label)}]`);
  for (const e of edges) {
    const arrow = e.style === "dashed" ? "-.->" : "-->";
    const label = e.label === undefined ? "" : `|${mermaidLabel(e.label)}|`;
    lines.push(`  ${idOf(e.from)} ${arrow}${label} ${idOf(e.to)}`);
  }
  lines.push("```");
  return {
    block: lines.join("\n"),
    nodes,
    edges,
    leftOut: unique.length - nodes.length,
  };
}
