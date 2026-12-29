// The output directory of hakutaku docs: where it is, what is in it, and how a run's files go
// into it. hakutaku overwrites or deletes only files that carry its marker. Any other file,
// outside explain/, stops the run with an error naming it; with --force the run goes on and
// still leaves every such file alone. explain/ holds the agent's files, which hakutaku reads
// elsewhere and never writes. A symlink anywhere in the directory, or on the way to the default
// one, is refused. A run of one level deletes stale marked files of that level only.
import {
  closeSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  readSync,
  rmdirSync,
  type Stats,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { comparePaths } from "../model/index.js";
import { hasMarker, MARKER_BYTES } from "./marker.js";

export type Level = "architecture" | "technical";
export const LEVELS: readonly Level[] = ["architecture", "technical"];

export const EXPLAIN_DIR = "explain";
// The brief for an agent, written whatever the levels.
export const BRIEF_PATH = "brief.md";
export const DEFAULT_OUT = "docs/hakutaku";

// A refusal the person can act on: printed as it is, with exit code 1.
export class OutputError extends Error {}

// One file of a run, at a path relative to the output directory, with "/" between segments.
export interface PlannedFile {
  path: string;
  content: string;
}

// The level a page belongs to; null for the files every run writes (the index, the brief, the
// manifest).
export function levelOf(path: string): Level | null {
  const top = path.split("/")[0];
  if (top === "architecture") return "architecture";
  if (top === "technical" || top === "usage") return "technical";
  return null;
}

const lstatOrNull = (path: string): Stats | null => {
  try {
    return lstatSync(path);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
};

// The output directory, absolute. Without --out, docs/hakutaku/ in the checkout, with no symlink
// on the way from the checkout, so it stays inside the checkout. An explicit --out may be
// anywhere, relative to cwd, but must not itself be a symlink or anything but a directory.
export function resolveOutDir(
  source: string,
  out: string | undefined,
  cwd: string,
): string {
  if (out !== undefined) {
    const dir = resolve(cwd, out);
    const st = lstatOrNull(dir);
    if (st?.isSymbolicLink()) {
      throw new OutputError(`the output directory is a symlink: ${dir}`);
    }
    if (st !== null && !st.isDirectory()) {
      throw new OutputError(`the output directory is not a directory: ${dir}`);
    }
    return dir;
  }
  const dir = join(source, DEFAULT_OUT);
  let at = source;
  for (const segment of DEFAULT_OUT.split("/")) {
    at = join(at, segment);
    const st = lstatOrNull(at);
    if (st === null) break;
    if (st.isSymbolicLink()) {
      throw new OutputError(
        `${relative(source, at)} in the checkout is a symlink; hakutaku docs writes only inside the checkout without --out`,
      );
    }
    if (!st.isDirectory()) {
      throw new OutputError(
        `${relative(source, at)} in the checkout is not a directory`,
      );
    }
  }
  return dir;
}

// What the output directory holds before a run: every file outside explain/, marked or not.
export interface OutputState {
  marked: string[]; // sorted
  unmarked: string[]; // sorted
  // the marked files of levels this run does not write, which it leaves in place
  kept(levels: readonly Level[]): string[];
}

function startOf(path: string): string {
  const fd = openSync(path, "r");
  try {
    const buf = Buffer.alloc(MARKER_BYTES);
    const n = readSync(fd, buf, 0, MARKER_BYTES, 0);
    return buf.subarray(0, n).toString("utf8");
  } finally {
    closeSync(fd);
  }
}

export function scanOutput(dir: string): OutputState {
  const marked: string[] = [];
  const unmarked: string[] = [];
  const top = lstatOrNull(dir);
  if (top !== null) {
    if (top.isSymbolicLink() || !top.isDirectory()) {
      throw new OutputError(`the output directory is not a directory: ${dir}`);
    }
    walk(dir, "", marked, unmarked);
  }
  marked.sort(comparePaths);
  unmarked.sort(comparePaths);
  return {
    marked,
    unmarked,
    kept: (levels) =>
      marked.filter((p) => {
        const level = levelOf(p);
        return level !== null && !levels.includes(level);
      }),
  };
}

// explain/ is the agent's: hakutaku reads it and never writes it. But the brief sends an agent
// to write there, so nothing in it may lead elsewhere: a symlink, or anything but a regular file
// or a directory, stops the run.
function checkExplain(dir: string): void {
  for (const name of readdirSync(dir).sort(comparePaths)) {
    const st = lstatSync(join(dir, name));
    if (st.isSymbolicLink()) {
      throw new OutputError(
        `${EXPLAIN_DIR}/${name} is a symlink; hakutaku docs will not send an agent to write through it. Remove it`,
      );
    }
    if (!st.isFile() && !st.isDirectory()) {
      throw new OutputError(
        `${EXPLAIN_DIR}/${name} is not a regular file; remove it`,
      );
    }
  }
}

function walk(
  dir: string,
  rel: string,
  marked: string[],
  unmarked: string[],
): void {
  for (const name of readdirSync(dir).sort(comparePaths)) {
    const path = rel === "" ? name : `${rel}/${name}`;
    const abs = join(dir, name);
    const st = lstatSync(abs);
    if (st.isSymbolicLink()) {
      throw new OutputError(`symlink in the output directory: ${path}`);
    }
    if (path === EXPLAIN_DIR) {
      if (!st.isDirectory()) {
        throw new OutputError(
          `${EXPLAIN_DIR} in the output directory is not a directory`,
        );
      }
      checkExplain(abs);
      continue;
    }
    if (st.isDirectory()) {
      walk(abs, path, marked, unmarked);
    } else if (st.isFile()) {
      (hasMarker(startOf(abs)) ? marked : unmarked).push(path);
    } else {
      throw new OutputError(
        `not a regular file in the output directory: ${path}`,
      );
    }
  }
}

export interface ApplyResult {
  written: string[];
  unchanged: string[];
  deleted: string[];
  skipped: string[]; // unmarked files left alone under --force
}

const MAX_LISTED = 10;

function listed(paths: string[]): string {
  const shown = paths.slice(0, MAX_LISTED).join(", ");
  return paths.length > MAX_LISTED
    ? `${shown} and ${paths.length - MAX_LISTED} more`
    : shown;
}

// Puts a run's files in place. Refuses, before anything is written, when an unmarked file sits
// outside explain/, unless force. Writes each planned file whose content changed, deletes each
// marked file the run no longer writes when its level is one this run writes (or it has none),
// then removes the directories that deleting left empty.
export function applyOutput(
  dir: string,
  state: OutputState,
  files: readonly PlannedFile[],
  opts: { force: boolean; levels: readonly Level[] },
): ApplyResult {
  for (const f of files) {
    if (
      isAbsolute(f.path) ||
      f.path.split("/").some((s) => s === ".." || s === "" || s === ".")
    ) {
      throw new RangeError(`not a relative docs path: ${f.path}`);
    }
  }
  // the brief is what an agent reads, so no file hakutaku did not write may stand in its place
  if (state.unmarked.includes(BRIEF_PATH)) {
    throw new OutputError(
      `${BRIEF_PATH} in the output directory was not written by hakutaku, and an agent would read it as the brief. Remove it; --force does not leave it in place`,
    );
  }
  if (state.unmarked.length > 0 && !opts.force) {
    throw new OutputError(
      `the output directory holds files hakutaku did not write: ${listed(state.unmarked)}. Move them, choose another --out, or pass --force to leave them alone and write the rest`,
    );
  }
  const unmarked = new Set(state.unmarked);
  const planned = new Set(files.map((f) => f.path));
  const result: ApplyResult = {
    written: [],
    unchanged: [],
    deleted: [],
    skipped: [...state.unmarked],
  };
  mkdirSync(dir, { recursive: true });
  for (const f of [...files].sort((a, b) => comparePaths(a.path, b.path))) {
    if (unmarked.has(f.path)) continue;
    const abs = join(dir, ...f.path.split("/"));
    const st = lstatOrNull(abs);
    if (st?.isFile() && readFileSync(abs, "utf8") === f.content) {
      result.unchanged.push(f.path);
      continue;
    }
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, f.content);
    result.written.push(f.path);
  }
  const emptied = new Set<string>();
  for (const path of state.marked) {
    if (planned.has(path)) continue;
    const level = levelOf(path);
    if (level !== null && !opts.levels.includes(level)) continue;
    unlinkSync(join(dir, ...path.split("/")));
    result.deleted.push(path);
    emptied.add(dirname(path));
  }
  removeEmptyDirs(dir, emptied);
  return result;
}

// Removes each directory in dirs, and its parents up to the output directory, while empty.
function removeEmptyDirs(dir: string, dirs: Set<string>): void {
  const sorted = [...dirs].sort(
    (a, b) => b.length - a.length || comparePaths(a, b),
  );
  for (const rel of sorted) {
    let at = rel;
    while (at !== "." && at !== "") {
      const abs = join(dir, ...at.split("/"));
      const st = lstatOrNull(abs);
      if (st === null || !st.isDirectory() || readdirSync(abs).length > 0)
        break;
      rmdirSync(abs);
      at = dirname(at);
    }
  }
}

// A path inside dir, for the summary: relative to cwd when it is under cwd, else absolute.
export function shownPath(path: string, cwd: string): string {
  const rel = relative(cwd, path);
  return rel !== "" &&
    !rel.startsWith(`..${sep}`) &&
    rel !== ".." &&
    !isAbsolute(rel)
    ? rel
    : path;
}
