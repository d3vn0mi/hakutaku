// The facts the docs are written from, read once per run from the repo's store through the query
// layer: the overview answer's tallies uncapped, the imports between components, the entry
// points, the cycles and code_rules' findings. Every list is in the order the tools give it.
import { comparePaths, type Id, type RepoId } from "../model/index.js";
import {
  componentImports,
  cyclesOf,
  type EntryPointRow,
  entryPointRows,
  type RepoTallies,
  repoTallies,
} from "../query/overview.js";
import { queryRules } from "../query/rules.js";
import { type StoreIndex, storeIndex } from "../query/store-index.js";
import type { Store } from "../store/index.js";
import {
  type Host,
  type OverviewRepoAnswer,
  type RulesAnswer,
  runTool,
  type ToolError,
} from "../tools/index.js";

export interface ComponentFacts {
  id: Id;
  path: string; // ends with "/"
  files: number;
  tests: number;
  lines: number;
  coreFiles: number;
  entryPoints: number;
}

export interface EntryPointFacts {
  id: Id; // the file, or the definition the manifest names
  file: string;
  qualname: string | null; // the definition's, when the manifest names one
  kind: string;
  via: string; // the manifest's path
  line: number;
}

// An entry point as the usage guide gives it: dev scripts included, with the name its manifest
// gives it (a command, a script, a unit, a route's URL path, or the file's own path).
export interface LaunchFacts {
  kind: string;
  name: string;
  file: string;
  qualname: string | null;
  via: string; // the manifest's path
  viaId: number; // the manifest's file id
  line: number;
}

export interface Facts {
  repo: RepoId;
  builtCommit: string; // 12 hex
  store: Store;
  ix: StoreIndex;
  tallies: RepoTallies;
  components: ComponentFacts[];
  dependsOn: Array<{ from: string; to: string; imports: number }>; // component paths
  entryPoints: EntryPointFacts[];
  launches: LaunchFacts[]; // by manifest path, then line, kind and name
  cycles: Id[][];
  // code_rules' findings, unpaged, in its order: cycles with the chain that closes them and
  // imports that break a rule. rulesRead says whether the build read a rules file.
  findings: RulesAnswer["findings"];
  rulesRead: boolean;
  // Whether a page may quote source lines: the repo's snippets are on and the map stores text.
  snippets: boolean;
}

export type FactsOut =
  | { ok: true; facts: Facts }
  | { ok: false; error: ToolError };

export function gatherFacts(
  host: Host,
  repo: RepoId,
  onInternalError: (err: unknown) => void,
): FactsOut {
  const overview = runTool(
    host,
    null,
    "code_overview",
    { repo },
    onInternalError,
  );
  if (!overview.ok) return { ok: false, error: overview.error };
  const answer = overview.answer as OverviewRepoAnswer;
  const store = host.open(null, repo);
  if ("code" in store) {
    return {
      ok: false,
      error:
        store.code === "not_built"
          ? {
              code: "not_built",
              message: "no usable store",
              reason: store.reason,
            }
          : { code: "unknown_repo", message: `unknown repo ${repo}` },
    };
  }
  const ix = storeIndex(store);
  const tallies = repoTallies(ix);
  return {
    ok: true,
    facts: {
      repo,
      builtCommit: answer.builtCommit,
      store,
      ix,
      tallies,
      components: tallies.components.map(({ component, tally }) => ({
        id: ix.idOfComponent(component.id),
        path: component.path,
        files: component.files,
        tests: component.tests,
        lines: component.lines,
        coreFiles: tally.coreFiles,
        entryPoints: tally.entryPoints,
      })),
      dependsOn: componentImports(ix).map((d) => ({
        from: d.from.path,
        to: d.to.path,
        imports: d.imports,
      })),
      entryPoints: entryPointRows(store, ix).map((row: EntryPointRow) => ({
        id:
          row.def_id === null
            ? ix.idOfFile(row.file_id)
            : ix.idOfDef(row.def_id),
        file: pathOf(ix, row.file_id),
        qualname: row.def_id === null ? null : defAt(ix, row.def_id).qualname,
        kind: row.kind,
        via: pathOf(ix, row.manifest_file_id),
        line: row.manifest_line,
      })),
      launches: launchesOf(store, ix),
      cycles: cyclesOf(store, ix, Number.POSITIVE_INFINITY).top,
      findings: rulesFindings(store, repo, answer.builtCommit),
      rulesRead: store.meta.rulesHash !== "",
      snippets: host.snippets(repo) && !store.meta.noSource,
    },
  };
}

function pathOf(ix: StoreIndex, fileId: number): string {
  const file = ix.files.get(fileId);
  if (file === undefined)
    throw new RangeError(`the store has no file ${fileId}`);
  return file.path;
}

interface LaunchRow {
  file_id: number;
  def_id: number | null;
  kind: string;
  manifest_file_id: number;
  manifest_line: number;
  name: string;
}

const LAUNCH_SQL =
  "SELECT file_id, def_id, kind, manifest_file_id, manifest_line, name FROM entry_points";

function launchesOf(store: Store, ix: StoreIndex): LaunchFacts[] {
  const rows = store.db.prepare(LAUNCH_SQL).all() as unknown as LaunchRow[];
  return rows
    .map((row) => ({
      kind: row.kind,
      name: row.name,
      file: pathOf(ix, row.file_id),
      qualname: row.def_id === null ? null : defAt(ix, row.def_id).qualname,
      via: pathOf(ix, row.manifest_file_id),
      viaId: row.manifest_file_id,
      line: row.manifest_line,
    }))
    .sort(
      (a, b) =>
        comparePaths(a.via, b.via) ||
        a.line - b.line ||
        comparePaths(a.kind, b.kind) ||
        comparePaths(a.name, b.name) ||
        comparePaths(a.file, b.file) ||
        comparePaths(a.qualname ?? "", b.qualname ?? ""),
    );
}

function defAt(ix: StoreIndex, defId: number) {
  const def = ix.defs.get(defId);
  if (def === undefined)
    throw new RangeError(`the store has no definition ${defId}`);
  return def;
}

// code_rules' answer before paging, which runTool does: limit only pages, so the query reads the
// store's every finding whatever it is. Its freshness is not part of the docs, so the context says
// fresh; only the findings are kept.
function rulesFindings(
  store: Store,
  repo: RepoId,
  builtCommit: string,
): RulesAnswer["findings"] {
  const out = queryRules(
    store,
    { repo, limit: 500 },
    { repo, builtCommit, stale: false, snippets: false },
  );
  if (!out.ok) throw new Error(`code_rules failed: ${out.error.message}`);
  return out.answer.findings;
}
