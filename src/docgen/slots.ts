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
import { comparePaths, type Id, parseId } from "../model/index.js";
import type { FileInfo } from "../query/store-index.js";
import { linkBetween } from "./escape.js";
import type { ExplainRead, Explanation } from "./explain.js";
import type { Facts } from "./facts.js";
import { slugBase } from "./slug.js";
import { quoted, renderSubset } from "./subset.js";

export type SlotKind = "summary";
export type SlotStatus = "fresh" | "stale" | "missing";

export interface SlotRecord {
  key: string;
  kind: SlotKind;
  target: Id;
  hash: string;
  page: string;
  status: SlotStatus;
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

  constructor(
    private readonly facts: Facts,
    private readonly read: ExplainRead,
    // every page these docs write, and each component's page by the component's path
    private readonly pages: ReadonlySet<string>,
    private readonly componentPages: ReadonlyMap<string, string>,
  ) {}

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
    const found: Explanation | undefined = this.read.explanations.get(key);
    const status: SlotStatus =
      found === undefined ? "missing" : found.hash === hash ? "fresh" : "stale";
    this.records.push({ key, kind, target, hash, page, status });
    if (found === undefined) {
      return [
        `*No explanation is written for this yet. An agent writes it to \`explain/${key}.md\`, against the source hash \`${hash}\`.*`,
        "",
      ];
    }
    const body = renderSubset(found.body, {
      headingLevel,
      link: (label, to) => this.link(page, label, to),
    });
    const head = status === "stale" ? [INFERRED, "", STALE_NOTE] : [INFERRED];
    return [
      quoted([...head, ...(body === "" ? [] : ["", body])].join("\n")),
      "",
    ];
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
