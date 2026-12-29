// Explanation slots: the places in a page where text a model wrote belongs. A slot has a kind, a
// target (a stable ID), a key that names its explain/ file, and a source hash of the store's
// content for its target, so a change to the code it covers makes its explanation stale.
//
// The key is the kind, a readable name of the target and a hash of the target's ID, always, so
// a key depends on nothing but its own slot and never moves when another component arrives.
// The source hash is sha256 of JSON [kind, [[path, blob_sha], ...]] over the slot's files in
// path order: it is the same on every machine, and holds no hakutaku version, so a release does
// not make every explanation stale.
import { createHash } from "node:crypto";
import { comparePaths, formatId, type Id, parseId } from "../model/index.js";
import type { FileInfo } from "../query/store-index.js";
import { code, linkBetween } from "./escape.js";
import type { ExplainRead, Explanation, Hop } from "./explain.js";
import type { Facts } from "./facts.js";
import { checkHop, DRAWN_HOPS, type EdgeKind } from "./flows.js";
import { type Diagram, flowchart } from "./mermaid.js";
import { BRIEF_PATH } from "./output.js";
import { slugBase } from "./slug.js";
import { plainProse, quoted, renderSubset } from "./subset.js";

export type SlotKind = "summary" | "data-flow";
export const SLOT_KINDS: readonly SlotKind[] = ["summary", "data-flow"];
const KINDS = SLOT_KINDS;

// A hop of a data flow as the page draws it; rejected hops are not among them.
export type HopRecord =
  | { from: Id; to: Id; status: "confirmed"; edge: EdgeKind; note: string }
  | { from: Id; to: Id; status: "inferred"; note: string };

// A hop the store could not place, by its explanation's file and its place in the list.
export interface RejectedHop {
  file: string;
  hop: number; // from 1
  from: string;
  to: string;
  reason: string;
}

const EDGE_TEXT: Readonly<Record<EdgeKind, string>> = {
  call: "a call",
  import: "an import",
};

// An explanation shown in another slot than its key names, since its target was renamed.
export interface MovedExplanation {
  file: string; // its name in explain/
  from: Id; // the target it names
  to: string; // the key of the slot it is shown in
}

// An explanation no slot shows: its file is left alone.
export interface OrphanExplanation {
  file: string;
  target: Id | null; // the target it names, if it names one
}

// The longest chain of renames followed.
const MAX_RENAMES = 32;
export type SlotStatus = "fresh" | "stale" | "missing";

export interface SlotRecord {
  key: string;
  kind: SlotKind;
  target: Id;
  hash: string;
  page: string;
  status: SlotStatus;
  hops?: HopRecord[]; // a data flow's, when its explanation is shown
}

// The lines hakutaku writes around an explanation, inside its block quote.
export const INFERRED =
  "**Inferred.** A model wrote this from the code; check it before relying on it.";
export const STALE_NOTE =
  "**Stale.** The code it covers changed after it was written.";

export function slotKey(kind: SlotKind, target: Id): string {
  const ref = parseId(target);
  const rest = target.slice(target.indexOf(":") + 1);
  const name = ref === null || ref.kind === "repo" ? "repo" : slugBase(rest);
  const hash = createHash("sha256").update(rest).digest("hex").slice(0, 8);
  return `${kind}-${name.slice(0, 64)}-${hash}`;
}

export function sourceHash(
  kind: SlotKind,
  files: ReadonlyArray<{ path: string; blob: string }>,
): string {
  const pairs = [...files]
    .sort((a, b) => comparePaths(a.path, b.path))
    .map((f) => [f.path, f.blob]);
  return createHash("sha256")
    .update(JSON.stringify([kind, pairs]))
    .digest("hex");
}

export class Slots {
  private readonly records: SlotRecord[] = [];
  private blobs: Map<number, string> | undefined;
  private renames: Map<string, string | null> | undefined;
  // The explanation each slot shows, by key, and whether it was moved there.
  private readonly placed = new Map<
    string,
    { explanation: Explanation; moved: boolean }
  >();
  private readonly movedList: MovedExplanation[] = [];
  private readonly orphanList: OrphanExplanation[] = [];
  private readonly rejectedList: RejectedHop[] = [];
  private readonly flowDiagrams = new Map<string, Diagram>();

  constructor(
    private readonly facts: Facts,
    read: ExplainRead,
    // every page these docs write, and each component's page by the component's path
    private readonly pages: ReadonlySet<string>,
    private readonly componentPages: ReadonlyMap<string, string>,
    // every slot of both levels, so an explanation is placed before any page is written
    targets: ReadonlyArray<{ kind: SlotKind; target: Id }>,
  ) {
    const keys = new Set(targets.map((t) => slotKey(t.kind, t.target)));
    const explanations = [...read.explanations.values()].sort((a, b) =>
      comparePaths(a.key, b.key),
    );
    for (const explanation of explanations) {
      if (keys.has(explanation.key)) {
        this.placed.set(explanation.key, { explanation, moved: false });
      }
    }
    // then those of renamed targets, each into its target's new slot if that slot has none
    for (const explanation of explanations) {
      if (keys.has(explanation.key)) continue;
      const file = `${explanation.key}.md`;
      const kind = KINDS.find((k) => explanation.key.startsWith(`${k}-`));
      const from = explanation.target;
      const to =
        from === undefined || kind === undefined
          ? null
          : this.renamedTarget(from);
      const key = to === null || kind === undefined ? null : slotKey(kind, to);
      if (
        from !== undefined &&
        key !== null &&
        keys.has(key) &&
        !this.placed.has(key)
      ) {
        this.placed.set(key, { explanation, moved: true });
        this.movedList.push({ file, from, to: key });
      } else {
        this.orphanList.push({ file, target: from ?? null });
      }
    }
  }

  // The explanations shown in another slot than their key names, and those shown in none.
  moved(): readonly MovedExplanation[] {
    return this.movedList;
  }
  orphans(): readonly OrphanExplanation[] {
    return this.orphanList;
  }
  // The hops of the data flows shown so far that name nothing the store holds.
  rejected(): readonly RejectedHop[] {
    return this.rejectedList;
  }

  // Where the store's renames take an ID of this repo: a file or a definition to its file's new
  // path, a component to the one component every renamed file under it went to. Null when the
  // renames take it nowhere, or to more than one place.
  renamedTarget(id: string): Id | null {
    const ref = parseId(id);
    if (ref === null) return null;
    const repo = this.facts.repo;
    const { ix } = this.facts;
    switch (ref.kind) {
      case "file":
      case "definition": {
        const path = this.follow(ref.path);
        if (path === null) return null;
        return ref.kind === "file"
          ? formatId({ kind: "file", repo, path })
          : formatId({ ...ref, repo, path });
      }
      case "directory": {
        const to = new Set<string>();
        for (const old of this.renameMap().keys()) {
          if (!old.startsWith(ref.path)) continue;
          const path = this.follow(old);
          const file = path === null ? undefined : ix.fileByPath.get(path);
          const component =
            file?.componentId == null
              ? undefined
              : ix.components.get(file.componentId);
          if (component === undefined) return null;
          to.add(component.path);
        }
        const [only] = to;
        return to.size === 1 && only !== ref.path
          ? formatId({ kind: "directory", repo, path: only })
          : null;
      }
      default:
        return null;
    }
  }

  // The path a renamed path ends at, if the store holds a file there.
  private follow(path: string): string | null {
    const map = this.renameMap();
    let at = path;
    const seen = new Set<string>([at]);
    for (let n = 0; n < MAX_RENAMES; n++) {
      const next = map.get(at);
      if (next === undefined) break;
      if (next === null || seen.has(next)) return null;
      seen.add(next);
      at = next;
    }
    if (at === path) return null;
    return this.facts.ix.fileByPath.has(at) ? at : null;
  }

  // Each old path's new path; null when the store renames it to more than one.
  private renameMap(): Map<string, string | null> {
    if (this.renames === undefined) {
      const rows = this.facts.store.db
        .prepare("SELECT old_path, new_path FROM renames")
        .all() as unknown as Array<{ old_path: string; new_path: string }>;
      const map = new Map<string, string | null>();
      for (const row of rows) {
        const held = map.get(row.old_path);
        map.set(
          row.old_path,
          held === undefined || held === row.new_path ? row.new_path : null,
        );
      }
      this.renames = map;
    }
    return this.renames;
  }

  // The diagram a rendered data-flow slot drew, if its explanation placed a hop.
  diagramOf(kind: SlotKind, target: Id): Diagram | undefined {
    return this.flowDiagrams.get(slotKey(kind, target));
  }

  // Every slot rendered so far, in page order.
  all(): readonly SlotRecord[] {
    return this.records;
  }

  // The slot's lines for a page: the explanation in its block, or the placeholder, then an empty
  // line, so nothing written after it can continue the block. headingLevel is the level of the
  // heading the slot sits under.
  render(
    page: string,
    kind: SlotKind,
    target: Id,
    files: readonly FileInfo[],
    headingLevel: number,
  ): string[] {
    const key = slotKey(kind, target);
    const hash = sourceHash(
      kind,
      files.map((f) => ({ path: f.path, blob: this.blobOf(f.id) })),
    );
    const place = this.placed.get(key);
    const found = place?.explanation;
    const flow =
      kind === "data-flow" && found?.hops !== undefined
        ? this.flow(page, `${found.key}.md`, found.hops)
        : undefined;
    const status: SlotStatus =
      found === undefined
        ? "missing"
        : !place?.moved && found.hash === hash && flow?.rejected !== true
          ? "fresh"
          : "stale";
    this.records.push({
      key,
      kind,
      target,
      hash,
      page,
      status,
      ...(flow === undefined ? {} : { hops: flow.hops }),
    });
    if (flow?.diagram !== undefined) this.flowDiagrams.set(key, flow.diagram);
    if (found === undefined) {
      return [
        `*No explanation is written for this yet: ${linkBetween("the brief", page, BRIEF_PATH)} asks an agent for it, in \`explain/${key}.md\` against the source hash \`${hash}\`.*`,
        "",
      ];
    }
    const body = renderSubset(found.body, {
      headingLevel,
      link: (label, to) => this.link(page, label, to),
    });
    const head = status === "stale" ? [INFERRED, "", STALE_NOTE] : [INFERRED];
    const parts = [...head, ...(flow?.lines ?? [])];
    return [
      quoted([...parts, ...(body === "" ? [] : ["", body])].join("\n")),
      "",
    ];
  }

  // A data flow's steps and diagram: every hop the store places, in the agent's order, with
  // the first DRAWN_HOPS drawn; rejected hops are counted, not shown, and recorded.
  private flow(
    page: string,
    file: string,
    hops: readonly Hop[],
  ): {
    lines: string[];
    hops: HopRecord[];
    rejected: boolean;
    diagram?: Diagram;
  } {
    const kept: HopRecord[] = [];
    hops.forEach((hop, i) => {
      const check = checkHop(this.facts, hop);
      if (check.status === "rejected") {
        this.rejectedList.push({
          file,
          hop: i + 1,
          from: hop.from,
          to: hop.to,
          reason: check.reason,
        });
        return;
      }
      kept.push({ from: hop.from, to: hop.to, ...check, note: hop.note });
    });
    const lines: string[] = [];
    if (kept.length > 0) {
      lines.push("");
      kept.forEach((hop, i) => {
        const label =
          hop.status === "confirmed"
            ? `confirmed by the map, ${EDGE_TEXT[hop.edge]}`
            : "inferred";
        const note = hop.note;
        lines.push(
          `${i + 1}. ${this.node(page, hop.from)} to ${this.node(page, hop.to)}: ${label}.${note === "" ? "" : ` ${plainProse(note)}`}`,
        );
      });
    }
    const left = hops.length - kept.length;
    if (left > 0) {
      lines.push(
        "",
        left === 1
          ? "1 hop is left out: it names something the map does not hold."
          : `${left} hops are left out: they name something the map does not hold.`,
      );
    }
    let drawnDiagram: Diagram | undefined;
    if (kept.length > 0) {
      const drawn = kept.slice(0, DRAWN_HOPS);
      const diagram = flowchart(
        {
          nodes: drawn.flatMap((hop) => [
            { key: hop.from, label: shown(hop.from) },
            { key: hop.to, label: shown(hop.to) },
          ]),
          edges: drawn.map((hop, i) => ({
            from: hop.from,
            to: hop.to,
            label: String(i + 1),
            style: hop.status === "confirmed" ? "solid" : "dashed",
          })),
        },
        "LR",
        2 * DRAWN_HOPS,
      );
      drawnDiagram = diagram;
      lines.push("", diagram.block);
      const undrawn = kept.length - drawn.length;
      if (undrawn > 0) {
        lines.push(
          "",
          undrawn === 1
            ? "The diagram leaves out the last hop."
            : `The diagram leaves out the last ${undrawn} hops.`,
        );
      }
    }
    return {
      lines,
      hops: kept,
      rejected: left > 0,
      ...(drawnDiagram === undefined ? {} : { diagram: drawnDiagram }),
    };
  }

  // A node of a flow, as a link to its page when it has one.
  private node(page: string, id: Id): string {
    return this.link(page, shown(id), id) ?? code(shown(id));
  }

  // A link from page to a page of these docs, or to the page about a stable ID the store holds;
  // null for any other target.
  private link(page: string, label: string, to: string): string | null {
    if (this.pages.has(to)) return linkBetween(label, page, to);
    const ref = parseId(to);
    if (ref === null || ref.repo !== this.facts.repo) return null;
    let target: string | undefined;
    switch (ref.kind) {
      case "repo":
        target = "README.md";
        break;
      case "directory":
        target = this.componentPages.get(ref.path);
        break;
      case "file":
      case "definition":
        target = this.pageOfFile(ref.path);
        break;
      case "external":
        target = undefined;
    }
    if (target === undefined || !this.pages.has(target)) return null;
    return linkBetween(label, page, target);
  }

  private pageOfFile(path: string): string | undefined {
    const { ix } = this.facts;
    const file = ix.fileByPath.get(path);
    if (file === undefined || file.componentId === null) return undefined;
    const component = ix.components.get(file.componentId);
    return component === undefined
      ? undefined
      : this.componentPages.get(component.path);
  }

  private blobOf(fileId: number): string {
    if (this.blobs === undefined) {
      const rows = this.facts.store.db
        .prepare("SELECT id, blob_sha FROM files")
        .all() as unknown as Array<{ id: number; blob_sha: string }>;
      this.blobs = new Map(rows.map((r) => [r.id, r.blob_sha]));
    }
    const blob = this.blobs.get(fileId);
    if (blob === undefined)
      throw new RangeError(`the store has no file ${fileId}`);
    return blob;
  }
}

// An ID as a page shows it: without its repo.
function shown(id: Id): string {
  return id.slice(id.indexOf(":") + 1);
}
