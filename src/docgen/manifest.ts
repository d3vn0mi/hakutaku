// manifest.json: what the docs hold, as data, for the tools that build on them (LaTeX, the
// animated page, the scheduled refresh) to read without parsing Markdown. Schema 1:
//
//   generator, schema, hakutaku, repo, builtCommit, contentHash, levels, edgeKinds, brief,
//   pages [{ path, level, title, diagrams [{ name, nodes [{ id, label }],
//            edges [{ from, to, label, style }], leftOut }] }],
//   slots [{ key, kind, target, page, hash, status, hops [{ from, to, status, edge, note }] }],
//   rejectedHops, moved, orphans, refused, kept
//
// Keys in that order, two-space JSON, a final newline. contentHash is sha256 over everything the
// manifest describes but the commit and the hakutaku version: its own fields, and the bytes of
// every file the run writes, with the index written as it would be at any commit. A commit that
// changes only the docs moves builtCommit and leaves contentHash alone; a release changes it only
// if the files it writes change.
import { createHash } from "node:crypto";
import type { RepoId } from "../model/index.js";
import { HAKUTAKU_VERSION } from "../version.js";
import type { ExplainProblem } from "./explain.js";
import { EDGE_KINDS } from "./flows.js";
import { JSON_MARKER } from "./marker.js";
import { BRIEF_PATH, type Level, levelOf, type PlannedFile } from "./output.js";
import type { Page } from "./page.js";
import type {
  MovedExplanation,
  OrphanExplanation,
  RejectedHop,
  SlotRecord,
} from "./slots.js";

export const MANIFEST_SCHEMA = 1;
export const MANIFEST_PATH = "manifest.json";

export interface ManifestInput {
  repo: RepoId;
  builtCommit: string;
  levels: readonly Level[];
  kept: readonly string[];
  pages: readonly Page[]; // the pages written, the index first
  slots: readonly SlotRecord[];
  rejected: readonly RejectedHop[];
  moved: readonly MovedExplanation[];
  orphans: readonly OrphanExplanation[];
  problems: readonly ExplainProblem[];
  // every other file the run writes, as it would be at any commit
  hashed: readonly PlannedFile[];
}

export function manifestText(input: ManifestInput): string {
  const described = {
    repo: input.repo,
    levels: [...input.levels],
    edgeKinds: [...EDGE_KINDS],
    brief: BRIEF_PATH,
    pages: input.pages.map((p) => ({
      path: p.path,
      level: levelOf(p.path),
      title: p.title,
      diagrams: p.diagrams.map(({ name, diagram }) => ({
        name,
        nodes: diagram.nodes.map((n) => ({ id: n.key, label: n.label })),
        edges: diagram.edges.map((e) => ({
          from: e.from,
          to: e.to,
          label: e.label ?? null,
          style: e.style ?? "solid",
        })),
        leftOut: diagram.leftOut,
      })),
    })),
    slots: input.slots.map((s) => ({
      key: s.key,
      kind: s.kind,
      target: s.target,
      page: s.page,
      hash: s.hash,
      status: s.status,
      hops:
        s.hops?.map((h) => ({
          from: h.from,
          to: h.to,
          status: h.status,
          edge: h.status === "confirmed" ? h.edge : null,
          note: h.note,
        })) ?? null,
    })),
    rejectedHops: input.rejected.map((h) => ({
      file: h.file,
      hop: h.hop,
      from: h.from,
      to: h.to,
      reason: h.reason,
    })),
    moved: input.moved.map((m) => ({ file: m.file, from: m.from, to: m.to })),
    orphans: input.orphans.map((o) => ({ file: o.file, target: o.target })),
    refused: input.problems.map((p) => ({ file: p.file, reason: p.reason })),
    kept: [...input.kept],
  };
  const files = [...input.hashed]
    .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
    .map((f) => [f.path, createHash("sha256").update(f.content).digest("hex")]);
  const contentHash = createHash("sha256")
    .update(JSON.stringify([described, files]))
    .digest("hex");
  const { repo, ...rest } = described;
  const manifest = {
    generator: "hakutaku docs",
    schema: MANIFEST_SCHEMA,
    hakutaku: HAKUTAKU_VERSION,
    repo,
    builtCommit: input.builtCommit,
    contentHash,
    ...rest,
  };
  const out = `${JSON.stringify(manifest, null, 2)}\n`;
  if (!out.startsWith(`{\n  ${JSON_MARKER},\n`)) {
    throw new Error("the manifest must start with the marker");
  }
  return out;
}
