// The output directory of hakutaku docs: where it is, what is in it, and how a run's files go
// into it. hakutaku overwrites or deletes only files that carry its marker, and deletes only
// those at a path of its own layout. Any other file, outside explain/, stops the run with an
// error naming it; with --force the run goes on and still leaves every such file alone, but a
// file hakutaku did not write where it would write a page stops the run even then. explain/
// holds the agent's files, which hakutaku reads elsewhere and never writes. A symlink anywhere in
// the directory, explain/ included, or on the way to the default one, is refused. A run of one
// level deletes stale marked files of that level only.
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
export const MANIFEST_PATH = "manifest.json";

// The pages every run of their level writes, whatever the repository.
export const FIXED_PAGES: readonly string[] = [
  "README.md",
  "architecture/overview.md",
  "architecture/entry-points.md",
  "architecture/data-flows.md",
  "architecture/quality.md",
  "architecture/limits.md",
  "usage/README.md",
];
// A component page's directory name, as slug.ts makes it.
const SLUG = /^[a-z0-9_]+(?:-{1,2}[a-z0-9_]+)*$/;

// Whether a path is one hakutaku docs could write: a fixed page, a component page, the brief or
// the manifest. Only such a marked file is deleted or kept; any other is left alone.
export function inLayout(path: string): boolean {
  if (FIXED_PAGES.includes(path) || path === BRIEF_PATH) return true;
  if (path === MANIFEST_PATH) return true;
  const parts = path.split("/");
  return (
    parts.length === 3 &&
    parts[0] === "technical" &&
    SLUG.test(parts[1] ?? "") &&
    parts[2] === "README.md"
  );
}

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
        return inLayout(p) && level !== null && !levels.includes(level);
      }),
  };
}

// explain/ is the agent's: hakutaku reads it and never writes it. But the brief sends an agent
// to write there, so nothing in it, at any depth, may lead elsewhere: a symlink, or anything but
// a regular file or a directory, stops the run.
function checkExplain(dir: string, rel = EXPLAIN_DIR): void {
  for (const name of readdirSync(dir).sort(comparePaths)) {
    const abs = join(dir, name);
    const path = `${rel}/${name}`;
    const st = lstatSync(abs);
    if (st.isSymbolicLink()) {
      throw new OutputError(
        `${path} is a symlink; hakutaku docs will not send an agent to write through it. Remove it`,
      );
    }
    if (st.isDirectory()) checkExplain(abs, path);
    else if (!st.isFile()) {
      throw new OutputError(`${path} is not a regular file; remove it`);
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

// Each refusal of a planned path, found before anything is written: a directory on its way that
// is not one, or the path itself, read where it stands (so a file system that ignores case reads
// the file it would really write), as anything but a regular file with the marker.
function preflight(dir: string, files: readonly PlannedFile[]): void {
  const checked = new Set<string>();
  for (const f of files) {
    const parts = f.path.split("/");
    for (let i = 1; i < parts.length; i += 1) {
      const rel = parts.slice(0, i).join("/");
      if (checked.has(rel)) continue;
      checked.add(rel);
      const st = lstatOrNull(join(dir, ...parts.slice(0, i)));
      if (st !== null && (st.isSymbolicLink() || !st.isDirectory())) {
        throw new OutputError(
          `${rel} in the output directory is not a directory, and hakutaku docs writes ${f.path} inside it. Move it, or choose another --out`,
        );
      }
    }
    const abs = join(dir, ...parts);
    const st = lstatOrNull(abs);
    if (st === null) continue;
    if (st.isSymbolicLink() || !st.isFile()) {
      throw new OutputError(
        `${f.path} in the output directory is not a regular file, and hakutaku docs writes a file there. Move it, or choose another --out`,
      );
    }
    if (!hasMarker(startOf(abs))) {
      throw new OutputError(
        f.path === BRIEF_PATH
          ? `${BRIEF_PATH} in the output directory was not written by hakutaku, and an agent would read it as the brief. Remove it; --force does not leave it in place`
          : `${f.path} in the output directory was not written by hakutaku, and hakutaku docs writes a page there. Move it, or choose another --out; --force does not leave it in place`,
      );
    }
  }
}

// A file system error while writing, as a refusal the person can act on.
function attempt<T>(what: string, path: string, act: () => T): T {
  try {
    return act();
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "an error";
    throw new OutputError(
      `could not ${what} ${path} (${code}); the run stopped`,
    );
  }
}

// Puts a run's files in place. Refuses, before anything is written, when an unmarked file sits
// outside explain/, unless force, and whatever force says when a planned path is taken by
// anything but a marked regular file. Removes a stale brief first and writes the new one last,
// so a run that fails leaves no brief to mislead an agent. Writes each planned file whose content
// changed, deletes each marked file of its own layout the run no longer writes when its level is
// one this run writes (or it has none), then removes the directories that deleting left empty.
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
  preflight(dir, files);
  if (state.unmarked.length > 0 && !opts.force) {
    throw new OutputError(
      `the output directory holds files hakutaku did not write: ${listed(state.unmarked)}. Move them, choose another --out, or pass --force to leave them alone and write the rest`,
    );
  }
  const planned = new Set(files.map((f) => f.path));
  const result: ApplyResult = {
    written: [],
    unchanged: [],
    deleted: [],
    skipped: [...state.unmarked],
  };
  attempt("create", "the output directory", () =>
    mkdirSync(dir, { recursive: true }),
  );
  const same = (f: PlannedFile, abs: string): boolean =>
    lstatOrNull(abs)?.isFile() === true &&
    attempt("read", f.path, () => readFileSync(abs, "utf8")) === f.content;
  const brief = files.find((f) => f.path === BRIEF_PATH);
  const briefAbs = join(dir, BRIEF_PATH);
  const briefSame = brief !== undefined && same(brief, briefAbs);
  if (!briefSame && lstatOrNull(briefAbs) !== null) {
    attempt("remove", BRIEF_PATH, () => unlinkSync(briefAbs));
  }
  const ordered = [...files].sort(
    (a, b) =>
      Number(a.path === BRIEF_PATH) - Number(b.path === BRIEF_PATH) ||
      comparePaths(a.path, b.path),
  );
  for (const f of ordered) {
    const abs = join(dir, ...f.path.split("/"));
    if (f === brief ? briefSame : same(f, abs)) {
      result.unchanged.push(f.path);
      continue;
    }
    attempt("write", f.path, () => {
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, f.content);
    });
    result.written.push(f.path);
  }
  result.unchanged.sort(comparePaths);
  result.written.sort(comparePaths);
  const emptied = new Set<string>();
  for (const path of state.marked) {
    if (planned.has(path) || !inLayout(path)) continue;
    const level = levelOf(path);
    if (level !== null && !opts.levels.includes(level)) continue;
    attempt("remove", path, () => unlinkSync(join(dir, ...path.split("/"))));
    result.deleted.push(path);
    emptied.add(dirname(path));
  }
  attempt("tidy", "the output directory", () => removeEmptyDirs(dir, emptied));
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
