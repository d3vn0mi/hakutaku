// A page of the docs as the pages module writes it: its path in the output directory, its title,
// its Markdown body without the marker, and the diagrams it draws, which the manifest lists.
import type { Diagram } from "./mermaid.js";

export interface Page {
  path: string;
  title: string;
  body: string;
  diagrams: Array<{ name: string; diagram: Diagram }>;
}

// Lines joined into a body ending with one line break.
export function lines(...parts: Array<string | readonly string[]>): string {
  return `${parts.flat().join("\n").replace(/\n+$/, "")}\n`;
}

// A Markdown table: the header cells and the rows, each cell already escaped for a table cell.
export function table(
  header: readonly string[],
  rows: ReadonlyArray<readonly string[]>,
): string[] {
  const row = (cells: readonly string[]) => `| ${cells.join(" | ")} |`;
  return [row(header), row(header.map(() => "---")), ...rows.map(row)];
}

// "1 file", "2 files".
export function count(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
