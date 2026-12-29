// Data flows: one data-flow slot for each entry point the overview lists, and the hops an agent
// wrote for it, checked against the store on every run.
//
// A hop joins two nodes the store holds: components, files, definitions or libraries. One whose
// end is not such a node is rejected: it is not drawn, and its explanation is stale. One the store
// backs with a direct edge from its from to its to, in that direction, is confirmed by the map
// with the edge's kind (EDGE_KINDS); any other hop is inferred. The flow is the model's reading
// either way, so it is written inside the inferred block.
import { comparePaths, type Id, parseId } from "../model/index.js";
import { calleesOf } from "../query/calls.js";
import { type Resolved, resolveTarget } from "../query/resolve.js";
import type { FileInfo } from "../query/store-index.js";
import { INLINE_CAPS } from "../tools/limits.js";
import type { Hop } from "./explain.js";
import type { Facts } from "./facts.js";

// The edges that confirm a hop: a call, from one definition to another, by a bound or scoped
// call site; an import, from one file to another or to a library, or from one component to
// another.
export const EDGE_KINDS = ["call", "import"] as const;
export type EdgeKind = (typeof EDGE_KINDS)[number];

// The most hops a flow's diagram draws; the list holds them all.
export const DRAWN_HOPS = 12;

export type HopCheck =
  | { status: "confirmed"; edge: EdgeKind }
  | { status: "inferred" }
  | { status: "rejected"; reason: string };

// The targets of the data-flow slots: the entry points the overview lists, each once.
export function flowTargets(facts: Facts): Id[] {
  const ids = facts.entryPoints
    .slice(0, INLINE_CAPS.repo.entryPoints)
    .map((e) => e.id);
  return [...new Set(ids)];
}

// The files a data-flow slot's source hash covers: the entry point's file and the repo files it
// imports, in path order.
export function flowFiles(facts: Facts, target: Id): FileInfo[] {
  const ref = parseId(target);
  if (ref === null || (ref.kind !== "file" && ref.kind !== "definition")) {
    throw new RangeError(`not an entry point: ${target}`);
  }
  const { ix } = facts;
  const file = ix.fileByPath.get(ref.path);
  if (file === undefined) throw new RangeError(`no file for ${target}`);
  const files = new Map([[file.id, file]]);
  for (const edge of ix.importsOut.get(file.id) ?? []) {
    const to = edge.dstFile === null ? undefined : ix.files.get(edge.dstFile);
    if (to !== undefined) files.set(to.id, to);
  }
  return [...files.values()].sort((a, b) => comparePaths(a.path, b.path));
}

export function checkHop(facts: Facts, hop: Hop): HopCheck {
  const from = nodeOf(facts, hop.from);
  if (typeof from === "string") return { status: "rejected", reason: from };
  const to = nodeOf(facts, hop.to);
  if (typeof to === "string") return { status: "rejected", reason: to };
  const edge = edgeBetween(facts, from, to);
  return edge === null ? { status: "inferred" } : { status: "confirmed", edge };
}

// The store's node an ID names, or why it names none.
function nodeOf(facts: Facts, id: string): Resolved | string {
  const ref = parseId(id);
  if (ref === null) return `${id}: not a stable ID`;
  if (ref.repo !== facts.repo) return `${id}: an ID of another repo`;
  if (ref.kind === "repo") {
    return `${id}: a hop joins components, files, definitions or libraries`;
  }
  const resolved = resolveTarget(facts.store, facts.repo, id, "hop");
  return "code" in resolved ? `${id}: the map holds no such node` : resolved;
}

function edgeBetween(
  facts: Facts,
  from: Resolved,
  to: Resolved,
): EdgeKind | null {
  const { ix } = facts;
  if (from.kind === "definition" && to.kind === "definition") {
    const calls = calleesOf(facts.store, from.defId).some(
      (link) => link.calleeDefId === to.defId && link.label !== "unscoped",
    );
    return calls ? "call" : null;
  }
  if (from.kind === "file" && (to.kind === "file" || to.kind === "external")) {
    const imports = (ix.importsOut.get(from.fileId) ?? []).some((edge) =>
      to.kind === "file"
        ? edge.dstFile === to.fileId
        : edge.dstExternal === to.externalId,
    );
    return imports ? "import" : null;
  }
  if (from.kind === "directory" && to.kind === "directory") {
    const component = (id: number) => ix.components.get(id)?.path;
    const a = component(from.componentId);
    const b = component(to.componentId);
    return facts.dependsOn.some((d) => d.from === a && d.to === b)
      ? "import"
      : null;
  }
  return null;
}
