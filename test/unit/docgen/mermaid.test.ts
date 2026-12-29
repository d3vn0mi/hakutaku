// Mermaid diagrams: capped, with what was left out counted, node ids generated, labels quoted,
// and the same graph giving the same text.
import { describe, expect, it } from "vitest";
import { DIAGRAM_CAP, flowchart } from "../../../src/docgen/mermaid.js";

const nodes = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    key: `k${String(i).padStart(2, "0")}`,
    label: `dir${i}/`,
  }));

describe("flowchart", () => {
  it("draws nodes and edges in a mermaid block", () => {
    const d = flowchart({
      nodes: [
        { key: "a", label: "web/src/" },
        { key: "b", label: "web/app/" },
      ],
      edges: [{ from: "b", to: "a", label: "3" }],
    });
    expect(d.block).toBe(
      [
        "```mermaid",
        "flowchart LR",
        '  n0["web/src/"]',
        '  n1["web/app/"]',
        '  n1 -->|"3"| n0',
        "```",
      ].join("\n"),
    );
    expect(d.leftOut).toBe(0);
  });

  it("caps the nodes at 12, keeping the first given, and counts the rest", () => {
    const all = nodes(15);
    const d = flowchart({
      nodes: all,
      edges: [
        { from: "k00", to: "k01" },
        { from: "k00", to: "k14" },
      ],
    });
    expect(DIAGRAM_CAP).toBe(12);
    expect(d.nodes.map((n) => n.key)).toEqual(
      all.slice(0, 12).map((n) => n.key),
    );
    expect(d.leftOut).toBe(3);
    expect(d.edges).toEqual([{ from: "k00", to: "k01" }]);
    expect(d.block).not.toContain("dir14/");
  });

  it("draws a dashed edge dashed", () => {
    const d = flowchart({
      nodes: [
        { key: "a", label: "a" },
        { key: "b", label: "b" },
      ],
      edges: [{ from: "a", to: "b", style: "dashed" }],
    });
    expect(d.block).toContain("  n0 -.-> n1");
  });

  it("never puts repository text in a node id or outside quotes", () => {
    const d = flowchart({
      nodes: [
        { key: 'x"]\n%%{init}%%', label: 'x"]\n%%{init}%%' },
        { key: "end", label: "end" },
      ],
      edges: [{ from: "end", to: 'x"]\n%%{init}%%', label: "a|b" }],
    });
    const lines = d.block.split("\n").slice(2, -1);
    for (const line of lines) {
      expect(line).toMatch(
        /^ {2}n\d+(\["[^"\n]*"\]| -->(\|"[^"\n]*"\|)? n\d+)$/,
      );
    }
  });

  it("gives the same text for the same graph", () => {
    const g = { nodes: nodes(5), edges: [{ from: "k01", to: "k00" }] };
    expect(flowchart(g).block).toBe(flowchart(g).block);
  });
});
