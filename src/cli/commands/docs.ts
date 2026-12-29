// hakutaku docs <id> [--out <dir>] [--level both|technical|architecture] [--force]
// Writes the repo's documentation, from its store as it is, into docs/hakutaku/ in its checkout,
// or into --out, and prints a short summary. Exit codes: 0 written, 1 failed (the message on
// stderr), 2 a usage error.
import { isAbsolute, join, relative, sep } from "node:path";
import { parseArgs } from "node:util";
import {
  applyOutput,
  BRIEF_PATH,
  buildDocs,
  EXPLAIN_DIR,
  LEVELS,
  type Level,
  levelOf,
  OutputError,
  readExplain,
  resolveOutDir,
  scanOutput,
  shownPath,
} from "../../docgen/index.js";
import {
  findEntry,
  registryHost,
  UnknownRepoError,
} from "../../registry/index.js";
import { errorDetail, printable } from "../table.js";
import type { CliIO, Command } from "./index.js";

// The output directory from the checkout's root, with "/" between segments, for the brief; null
// when it is the root itself or outside the checkout, where the brief names files from itself.
function fromRoot(source: string, dir: string): string | null {
  const rel = relative(source, dir);
  if (
    rel === "" ||
    isAbsolute(rel) ||
    rel === ".." ||
    rel.startsWith(`..${sep}`)
  ) {
    return null;
  }
  return rel.split(sep).join("/");
}

const USAGE =
  "usage: hakutaku docs <id> [--out <dir>] [--level both|technical|architecture] [--force]\n";

const OPTIONS = {
  out: { type: "string" },
  level: { type: "string" },
  force: { type: "boolean" },
} as const;

const parse = (argv: string[]) =>
  parseArgs({
    args: argv,
    options: OPTIONS,
    allowPositionals: true,
    strict: true,
  });

function usageError(io: CliIO, message: string): number {
  io.stderr(`hakutaku docs: ${printable(message)}\n${USAGE}`);
  return 2;
}

function levelsOf(level: string | undefined): readonly Level[] | null {
  if (level === undefined || level === "both") return LEVELS;
  if (level === "technical" || level === "architecture") return [level];
  return null;
}

async function run(argv: string[], io: CliIO): Promise<number> {
  let parsed: ReturnType<typeof parse>;
  try {
    parsed = parse(argv);
  } catch (error) {
    return usageError(io, (error as Error).message);
  }
  const { values, positionals } = parsed;
  const [id] = positionals;
  if (id === undefined || positionals.length !== 1) {
    return usageError(io, `expected one <id>, got ${positionals.length}`);
  }
  for (const name of ["out", "level"] as const) {
    if (values[name] === "") return usageError(io, `--${name} is empty`);
  }
  const levels = levelsOf(values.level);
  if (levels === null) {
    return usageError(io, "--level must be both, technical or architecture");
  }
  let host: ReturnType<typeof registryHost>;
  try {
    host = registryHost({ repos: [id], allowRefresh: false });
  } catch (error) {
    if (!(error instanceof UnknownRepoError)) throw error;
    io.stderr(`hakutaku docs: ${printable(error.message)}\n`);
    return 2;
  }
  const entry = findEntry(id);
  if (entry === null) {
    io.stderr(`hakutaku docs: no repo is registered as ${printable(id)}\n`);
    return 2;
  }
  const fail = (message: string): number => {
    io.stderr(`hakutaku docs: ${printable(message)}\n`);
    return 1;
  };
  try {
    const cwd = process.cwd();
    const dir = resolveOutDir(entry.source, values.out, cwd);
    const state = scanOutput(dir);
    const built = buildDocs({
      host,
      repo: entry.id,
      levels,
      kept: state.kept(levels),
      explain: readExplain(join(dir, EXPLAIN_DIR)),
      where: fromRoot(entry.source, dir),
      onInternalError: (err) =>
        io.stderr(`hakutaku docs: internal error: ${errorDetail(err)}\n`),
    });
    if (!built.ok) {
      if (built.error.code === "not_built") {
        return fail(
          `${id} has no usable store (${built.error.reason ?? built.error.message}); build it with hakutaku map ${entry.source}`,
        );
      }
      return fail(built.error.message);
    }
    const result = applyOutput(dir, state, built.files, {
      force: values.force === true,
      levels,
    });
    const lines = [
      `hakutaku docs: ${result.written.length} written, ${result.unchanged.length} unchanged, ${result.deleted.length} removed in ${shownPath(dir, cwd)}`,
    ];
    if (result.skipped.length > 0) {
      lines.push(
        `left alone (not written by hakutaku): ${result.skipped.join(", ")}`,
      );
    }
    const counted = { fresh: 0, stale: 0, missing: 0 };
    for (const slot of built.slots) {
      const level = levelOf(slot.page);
      if (level === null || levels.includes(level)) counted[slot.status] += 1;
    }
    lines.push(
      `explanations: ${counted.fresh} fresh, ${counted.stale} stale, ${counted.missing} missing; the brief for an agent is ${shownPath(join(dir, BRIEF_PATH), cwd)}`,
    );
    for (const moved of built.moved) {
      lines.push(
        `${EXPLAIN_DIR}/${moved.file}: its target ${moved.from} was renamed; shown, marked stale, in the slot ${moved.to}`,
      );
    }
    for (const hop of built.rejected) {
      lines.push(
        `${EXPLAIN_DIR}/${hop.file}: hop ${hop.hop} is left out, ${hop.reason}; the flow is marked stale`,
      );
    }
    for (const orphan of built.orphans) {
      lines.push(
        `${EXPLAIN_DIR}/${orphan.file}: orphaned, no slot has its key${orphan.target === null ? "" : ` or its target ${orphan.target}`}; it is left alone`,
      );
    }
    for (const problem of built.problems) {
      lines.push(
        `${EXPLAIN_DIR}/${problem.file}: ${problem.reason}; it is left alone and not shown`,
      );
    }
    const freshness = host.freshness(id);
    if (freshness.stale !== false) {
      lines.push(
        `the store is ${freshness.stale === true ? "stale" : "of unknown freshness"}${freshness.reason === undefined ? "" : `: ${freshness.reason}`}; run hakutaku map to bring it up to date`,
      );
    }
    io.stdout(`${lines.map((l) => printable(l)).join("\n")}\n`);
    return 0;
  } catch (error) {
    if (error instanceof OutputError) return fail(error.message);
    throw error;
  }
}

export const docsCommand: Command = {
  name: "docs",
  summary: "write Markdown documentation of a repo, from its map",
  run,
};
