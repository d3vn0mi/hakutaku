// The profile generator: a layout profile read from a snapshot's files, as data. Nothing
// in the snapshot runs, and nothing outside it is read: the walk follows no symbolic link, and
// opens no file that is not regular, so a FIFO never blocks it.
//
// - Aliases come from each tsconfig*.json's compilerOptions.paths, and from each package.json
//   with a name: its exports, or, without exports, its main and its src/ directory. A key that
//   two sources map to different targets is a conflict, and stays out of the profile.
// - typescript.tsconfigs lists every tsconfig*.json. python.roots come from the __init__.py
//   files, and python.singleFileModules from pyproject.toml's [tool.setuptools] py-modules.
// - components is [] (hakutaku finds them), and every other field is DEFAULT_PROFILE's.
// - A package.json or tsconfig*.json under a node_modules directory gives no alias, tsconfig or
//   warning: Node finds such a package by itself, and two copies of one package would conflict.
//
// A file that cannot be read or does not parse gives nothing, and a file over the source cap is
// not read, as export keeps only its metadata. Every list is in path order, and the aliases are
// written in that order, so the profile's JSON does not depend on the order in which the file
// system lists the files.
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readSync,
  type Stats,
} from "node:fs";
import { join, posix } from "node:path";
import { classifyFile, computeComponents } from "../extract/classify.js";
import {
  isObject,
  repoPath,
  type TsconfigDirs,
} from "../manifests/built-paths.js";
import {
  type ManifestInput,
  pythonModuleIndex,
  readEntryPoints,
  sourceForBuilt,
} from "../manifests/index.js";
import {
  comparePaths,
  type FileKind,
  type GitMode,
  matchGlob,
} from "../model/index.js";
import { parseJsonc } from "./formats/jsonc.js";
import { parseTomlSubset } from "./formats/toml.js";
import { DEFAULT_PROFILE } from "./load.js";
import type { Profile } from "./types.js";

// The generator's answer, plus warnings: each extends into node_modules.
export interface GenerateResult {
  profile: Profile;
  conflicts: string[];
  found: {
    aliases: number;
    pythonRoots: string[];
    components: string[];
    launchManifests: number;
  };
  warnings: string[];
}

// The source cap: export keeps only the metadata of a larger file.
const SOURCE_CAP = 1_048_576;
// What classifyFile reads of a file.
const HEAD_BYTES = 8000;
// The conditions an export's target is looked up under, in this order.
const CONDITIONS = ["types", "import", "node", "default", "require"] as const;
// A name Python can import, as str.isidentifier() reads one (src/manifests/python-modules.ts).
const IDENTIFIER = /^[\p{XID_Start}_]\p{XID_Continue}*$/u;
// The files that make their directory a package root.
const PACKAGE_MANIFESTS: ReadonlySet<string> = new Set([
  "package.json",
  "pyproject.toml",
  "setup.cfg",
]);

const decoder = new TextDecoder();

export async function generateProfile(
  snapshotDir: string,
): Promise<GenerateResult> {
  const files = listFiles(snapshotDir);
  const sorted = files.map((file) => file.path);
  const paths: ReadonlySet<string> = new Set(sorted);
  // A file's text, or null when it cannot be read or is over the source cap.
  const read = (path: string): string | null => {
    if (!paths.has(path)) return null;
    const bytes = readBytes(join(snapshotDir, path), SOURCE_CAP, true);
    return bytes === null ? null : decoder.decode(bytes);
  };
  // A file's JSONC value, or undefined when it cannot be read or does not parse.
  const readJsonc = (path: string): unknown => {
    const text = read(path);
    if (text === null) return undefined;
    try {
      return parseJsonc(text);
    } catch {
      return undefined;
    }
  };

  const warnings: string[] = [];
  const aliases = new Map<string, string[][]>(); // key -> each different target list
  const add = (key: string, targets: ReadonlyArray<string | null>): void => {
    // TypeScript allows one "*" in a key and in each of its targets
    if (stars(key) > 1) return;
    const list = [
      ...new Set(
        targets.filter((t): t is string => t !== null && stars(t) <= 1),
      ),
    ];
    if (list.length === 0) return;
    const lists = aliases.get(key);
    if (lists === undefined) aliases.set(key, [list]);
    else if (!lists.some((l) => compareLists(l, list) === 0)) lists.push(list);
  };

  const tsconfigs = sorted.filter(
    (path) => !vendored(path) && matchGlob("tsconfig*.json", path),
  );
  const tsconfigDirs: TsconfigDirs[] = [];
  for (const path of tsconfigs) {
    const config = readJsonc(path);
    if (!isObject(config)) continue;
    for (const spec of specsOf(config.extends)) {
      if (intoNodeModules(spec)) {
        warnings.push(`${path}: extends ${spec} was not resolved`);
      }
    }
    const options = config.compilerOptions;
    if (!isObject(options)) continue;
    const dir = posix.dirname(path);
    const dirs: TsconfigDirs = { dir };
    if (typeof options.outDir === "string") dirs.outDir = options.outDir;
    if (typeof options.rootDir === "string") dirs.rootDir = options.rootDir;
    tsconfigDirs.push(dirs);
    if (!isObject(options.paths)) continue;
    // each target relative to baseUrl, itself relative to the tsconfig's directory, else to
    // that directory; an absolute one, or one leaving the repo, is left out
    const { baseUrl } = options;
    const base =
      typeof baseUrl !== "string"
        ? dir
        : baseUrl.startsWith("/")
          ? null
          : posix.join(dir, baseUrl);
    if (base === null) continue;
    for (const [key, targets] of Object.entries(options.paths)) {
      if (!Array.isArray(targets)) continue;
      add(
        key,
        targets.map((t: unknown) =>
          typeof t === "string" ? repoPath(base, t) : null,
        ),
      );
    }
  }

  // built on the first pattern export
  let matcher: ((pattern: string) => boolean) | undefined;
  for (const path of sorted) {
    if (posix.basename(path) !== "package.json" || vendored(path)) continue;
    const manifest = readJsonc(path);
    if (!isObject(manifest)) continue;
    const { name } = manifest;
    if (typeof name !== "string" || name === "") continue;
    const dir = posix.dirname(path);
    // a path relative to the package, mapped to its source; in a pattern, "*" stands for one
    // or more characters of a tracked path, and the found target drops an extension
    // TypeScript adds itself
    const source = (target: string, pattern: boolean): string | null => {
      const built = repoPath(dir, target);
      if (built === null) return null;
      if (!pattern || stars(built) !== 1) {
        return sourceForBuilt(built, tsconfigDirs, (p) => paths.has(p));
      }
      matcher ??= patternMatcher(sorted);
      const found = sourceForBuilt(built, tsconfigDirs, matcher);
      return found === null ? null : withoutImpliedExtension(found);
    };
    if (manifest.exports !== undefined && manifest.exports !== null) {
      for (const [key, value] of subpathsOf(manifest.exports)) {
        if (key !== "." && !key.startsWith("./")) continue;
        const target = firstString(value);
        if (target === null || !isExportTarget(target)) continue;
        add(name + key.slice(1), [source(target, stars(key) === 1)]);
      }
      continue;
    }
    if (typeof manifest.main === "string") {
      add(name, [source(manifest.main, false)]);
    }
    const src = posix.join(dir, "src");
    if (!under(sorted, `${src}/`).next().done) add(`${name}/*`, [`${src}/*`]);
  }

  const entries: Array<[string, string[]]> = [];
  const conflicts: string[] = [];
  for (const key of [...aliases.keys()].sort(comparePaths)) {
    const [first, ...others] = (aliases.get(key) ?? []).sort(compareLists);
    if (first === undefined) continue;
    if (others.length === 0) entries.push([key, first]);
    for (const other of others) {
      conflicts.push(
        `two packages export ${JSON.stringify(key)}: ${shown(first)} and ${shown(other)}; name one in the profile`,
      );
    }
  }

  // The roots: from each directory holding an __init__.py ("" for the repo top), up to the top of
  // its package; the root is that top's parent, and the repo top, ".", at most.
  const packages = new Set<string>();
  for (const path of sorted) {
    if (posix.basename(path) === "__init__.py") packages.add(parentOf(path));
  }
  const roots = new Set<string>();
  for (const dir of packages) {
    // "" for a package at, or directly under, the repo top
    const root = parentOf(topOfPackage(dir, packages));
    roots.add(root === "" ? "." : root);
  }

  const modules = new Set<string>();
  for (const path of sorted) {
    if (posix.basename(path) !== "pyproject.toml") continue;
    const text = read(path);
    if (text === null) continue;
    const { tool } = parseTomlSubset(text);
    const setuptools = isObject(tool) ? tool.setuptools : undefined;
    const names = isObject(setuptools) ? setuptools["py-modules"] : undefined;
    if (!Array.isArray(names)) continue;
    const dir = posix.dirname(path);
    for (const name of names) {
      if (typeof name !== "string" || !IDENTIFIER.test(name)) continue;
      const file = [
        posix.join(dir, `${name}.py`),
        posix.join(dir, "src", `${name}.py`),
      ].find((p) => paths.has(p));
      if (file !== undefined) modules.add(file);
    }
  }

  const profile = structuredClone(DEFAULT_PROFILE);
  profile.typescript = { aliases: Object.fromEntries(entries), tsconfigs };
  profile.python = {
    roots: [...roots].sort(comparePaths),
    singleFileModules: [...modules].sort(comparePaths),
  };

  const kinds = new Map<string, FileKind>();
  for (const path of sorted) {
    const head =
      readBytes(join(snapshotDir, path), HEAD_BYTES, false) ??
      new Uint8Array(0);
    kinds.set(path, classifyFile(path, head, profile).kind);
  }
  const packageRoots = new Set<string>();
  for (const path of sorted) {
    const dir = posix.dirname(path);
    if (PACKAGE_MANIFESTS.has(posix.basename(path)) && dir !== ".") {
      packageRoots.add(`${dir}/`);
    }
  }
  // computeComponents reads no line count; with no import graph here, no file is test-support.
  const { components } = computeComponents(
    sorted.map((path) => ({
      path,
      kind: kinds.get(path) ?? "other",
      lines: 0,
    })),
    packageRoots,
    profile.python.roots,
    profile.components,
  );
  const input: ManifestInput = {
    paths,
    modes: new Map(files.map((file) => [file.path, file.mode])),
    read,
    profile,
    isTest: (path) => kinds.get(path) === "test",
    pythonModules: pythonModuleIndex(
      paths,
      profile.python.roots,
      profile.python.singleFileModules,
    ),
  };
  const manifests = new Set(readEntryPoints(input).map((f) => f.manifest));

  return {
    profile,
    conflicts,
    found: {
      aliases: entries.length,
      pythonRoots: [...profile.python.roots],
      components: components.map((c) => c.path),
      launchManifests: manifests.size,
    },
    warnings,
  };
}

// Every regular file under `root`, by its repo path, in path order, with its git mode: git's
// rule makes a file 100755 when its owner may execute it. Each entry that is not a directory is
// lstat'ed, so links, FIFOs, sockets and devices are skipped, and no link is followed.
function listFiles(root: string): Array<{ path: string; mode: GitMode }> {
  const files: Array<{ path: string; mode: GitMode }> = [];
  const pending = [""];
  for (let dir = pending.pop(); dir !== undefined; dir = pending.pop()) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = dir === "" ? entry.name : `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        pending.push(path);
        continue;
      }
      let stats: Stats;
      try {
        stats = lstatSync(join(root, path));
      } catch {
        continue;
      }
      if (!stats.isFile()) continue;
      files.push({
        path,
        mode: (stats.mode & 0o100) === 0 ? "100644" : "100755",
      });
    }
  }
  return files.sort((a, b) => comparePaths(a.path, b.path));
}

// At most `limit` bytes of a regular file, opened without following a link or waiting on a
// FIFO; null when it cannot be read, or when `whole` asks for all of a file over `limit`.
function readBytes(
  file: string,
  limit: number,
  whole: boolean,
): Uint8Array | null {
  let fd: number;
  try {
    fd = openSync(
      file,
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
  } catch {
    return null;
  }
  try {
    const stats = fstatSync(fd);
    if (!stats.isFile() || (whole && stats.size > limit)) return null;
    const bytes = new Uint8Array(Math.min(stats.size, limit));
    let length = 0;
    while (length < bytes.length) {
      const n = readSync(fd, bytes, length, bytes.length - length, length);
      if (n === 0) break;
      length += n;
    }
    return bytes.subarray(0, length);
  } catch {
    return null;
  } finally {
    closeSync(fd);
  }
}

// The sorted paths that start with `prefix`, which path order keeps together.
function* under(sorted: readonly string[], prefix: string): Generator<string> {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((sorted[mid] ?? "") < prefix) lo = mid + 1;
    else hi = mid;
  }
  for (let i = lo; i < sorted.length; i++) {
    const path = sorted[i] ?? "";
    if (!path.startsWith(prefix)) return;
    yield path;
  }
}

// Whether a sorted path matches a pattern whose one "*" stands for one or more characters, "/"
// included, as in an exports pattern. A scan of the paths under each pattern's prefix would cost
// a package.json of many pattern exports the tree's size for each one, so the paths are indexed
// once: the paths starting with the prefix are a run of `sorted`, and those ending with the
// suffix a run of the reversed paths in order. levels[k] holds each path's rank among the
// reversed paths, in runs of 2^k paths of `sorted`, each run in order, so a pattern takes
// O(log² n) steps to find a path in both runs, plus one step for each path in both that is too
// short for its "*" to match a character. Such a path is the prefix and the suffix overlapping or
// touching, one for each length, so there are at most one more of them than the shorter of the
// two has characters.
function patternMatcher(
  sorted: readonly string[],
): (pattern: string) => boolean {
  const n = sorted.length;
  const reversed = sorted.map(reverse);
  const byEnd = Array.from({ length: n }, (_, i) => i).sort((a, b) =>
    comparePaths(reversed[a] ?? "", reversed[b] ?? ""),
  );
  const ends = byEnd.map((i) => reversed[i] ?? "");
  const levels: Int32Array[] = [new Int32Array(n)];
  byEnd.forEach((i, rank) => {
    (levels[0] as Int32Array)[i] = rank;
  });
  for (let width = 1; width < n; width *= 2) {
    const prev = levels[levels.length - 1] as Int32Array;
    const next = new Int32Array(n);
    for (let lo = 0; lo < n; lo += 2 * width) {
      const mid = Math.min(lo + width, n);
      const hi = Math.min(lo + 2 * width, n);
      let i = lo;
      let j = mid;
      for (let k = lo; k < hi; k++) {
        next[k] =
          j >= hi || (i < mid && (prev[i] ?? 0) < (prev[j] ?? 0))
            ? (prev[i++] ?? 0)
            : (prev[j++] ?? 0);
      }
    }
    levels.push(next);
  }
  return (pattern) => {
    const star = pattern.indexOf("*");
    const prefix = pattern.slice(0, star);
    const suffix = pattern.slice(star + 1);
    const shortest = prefix.length + suffix.length + 1;
    const [a, b] = runOf(sorted, prefix);
    const [c, d] = runOf(ends, reverse(suffix));
    // [a, b) split into aligned runs of 2^k paths, each searched for a rank in [c, d)
    for (let pos = a; pos < b; ) {
      let k = 0;
      while (
        k + 1 < levels.length &&
        pos % (2 << k) === 0 &&
        pos + (2 << k) <= b
      ) {
        k++;
      }
      const level = levels[k] as Int32Array;
      const end = pos + (1 << k);
      for (let i = lowerBound(level, pos, end, c); i < end; i++) {
        const rank = level[i] ?? d;
        if (rank >= d) break;
        if ((sorted[byEnd[rank] ?? 0] ?? "").length >= shortest) return true;
      }
      pos = end;
    }
    return false;
  };
}

// A string with its UTF-16 code units in reverse order, so that "ends with" reads as "starts with".
const reverse = (s: string): string => s.split("").reverse().join("");

// The run of a sorted list whose strings start with `prefix`, as [start, end).
function runOf(list: readonly string[], prefix: string): [number, number] {
  const search = (inRun: boolean): number => {
    let lo = 0;
    let hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      const s = list[mid] ?? "";
      if (s < prefix || (inRun && s.startsWith(prefix))) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };
  return [search(false), search(true)];
}

// The first index in [lo, hi) of an ordered run whose value is at least `value`.
function lowerBound(
  run: Int32Array,
  lo: number,
  hi: number,
  value: number,
): number {
  let l = lo;
  let h = hi;
  while (l < h) {
    const mid = (l + h) >>> 1;
    if ((run[mid] ?? 0) < value) l = mid + 1;
    else h = mid;
  }
  return l;
}

const stars = (s: string): number => s.split("*").length - 1;

// The extensions TypeScript tries by itself for a path without one: its own, then .js and
// .jsx, which the generated tsconfig's allowJs lets it try.
const IMPLIED_EXTENSIONS: ReadonlySet<string> = new Set([
  ".ts",
  ".tsx",
  ".d.ts",
  ".js",
  ".jsx",
]);

// A pattern target without the extension that is all that follows its "*", when TypeScript
// adds that extension back by itself: lib/core/src/*.ts is written lib/core/src/*, the form
// of <dir>/src/*, so that it agrees with a tsconfig alias for the same files. .mts, .cts,
// .mjs, .cjs, .json and */index.ts stay as they are.
function withoutImpliedExtension(target: string): string {
  const suffix = target.slice(target.indexOf("*") + 1);
  return IMPLIED_EXTENSIONS.has(suffix)
    ? target.slice(0, target.length - suffix.length)
    : target;
}

// Whether a path lies under a node_modules directory.
const vendored = (path: string): boolean =>
  `/${path}`.includes("/node_modules/");

// A path's directory, "" for the repo top.
const parentOf = (path: string): string =>
  path.slice(0, Math.max(0, path.lastIndexOf("/")));

// Whether a directory's name is one Python can import.
const importable = (dir: string): boolean =>
  IDENTIFIER.test(posix.basename(dir));

// The topmost directory of the package that holds `dir`: up while the parent holds an __init__.py
// too, and across the directories that hold none to the regular package above them. Python reads
// such a directory as a namespace portion of that package (PEP 420), and names its modules from
// the package, not from the directory.
function topOfPackage(dir: string, packages: ReadonlySet<string>): string {
  let top = dir;
  for (;;) {
    while (top !== "" && packages.has(parentOf(top))) top = parentOf(top);
    const above = topOfPackageAbove(top, packages);
    if (above === null) return top;
    top = above;
  }
}

// The top of the nearest regular package above `dir`, past the directories between that hold no
// __init__.py; null where there is none, or where a name on the way up, the package's own chain
// included, is one Python cannot import: no root above it could name the files below it, which
// the files-indexed gate still expects. The repo top is not that package, since no root inside
// the repo can name it.
function topOfPackageAbove(
  dir: string,
  packages: ReadonlySet<string>,
): string | null {
  let above = parentOf(dir);
  while (above !== "" && !packages.has(above)) {
    if (!importable(above)) return null;
    above = parentOf(above);
  }
  if (above === "" || !importable(above)) return null;
  let top = above;
  while (top !== "" && packages.has(parentOf(top))) {
    top = parentOf(top);
    if (top !== "" && !importable(top)) return null;
  }
  return top;
}

// extends: one spec, or a list of them.
const specsOf = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : Array.isArray(value)
      ? value.filter((v): v is string => typeof v === "string")
      : [];

// Whether TypeScript looks an extends up in node_modules: a spec that is not a path ("./",
// "../" or "/", reading "\" as "/" as TypeScript does), or a path through node_modules.
function intoNodeModules(spec: string): boolean {
  const s = spec.replaceAll("\\", "/");
  const isPath = s.startsWith("./") || s.startsWith("../") || s.startsWith("/");
  return !isPath || s.split("/").includes("node_modules");
}

// A package's exports as Node reads them: a string, an array, or an object of conditions is
// the entry for "."; an object whose keys all start with "." maps subpaths; an object mixing
// the two is refused, as Node refuses it.
function subpathsOf(exports: unknown): Array<[string, unknown]> {
  if (typeof exports === "string" || Array.isArray(exports)) {
    return [[".", exports]];
  }
  if (!isObject(exports)) return [];
  const keys = Object.keys(exports);
  const subpaths = keys.filter((key) => key.startsWith("."));
  if (subpaths.length === 0) return [[".", exports]];
  return subpaths.length === keys.length ? Object.entries(exports) : [];
}

// The first string found depth first: a string itself, an array's elements in order, and an
// object's CONDITIONS in their order.
function firstString(value: unknown): string | null {
  if (typeof value === "string") return value;
  const next = Array.isArray(value)
    ? value
    : isObject(value)
      ? CONDITIONS.filter((c) => Object.hasOwn(value, c)).map((c) => value[c])
      : [];
  for (const v of next) {
    const found = firstString(v);
    if (found !== null) return found;
  }
  return null;
}

// Node's rule for an export's target: "./", then no "", ".", ".." or node_modules segment.
const isExportTarget = (target: string): boolean =>
  target.startsWith("./") &&
  target
    .slice(2)
    .split(/[/\\]/)
    .every(
      (s) =>
        s !== "" &&
        s !== "." &&
        s !== ".." &&
        s.toLowerCase() !== "node_modules",
    );

// Target lists in path order, element by element, a list before a longer one it begins.
function compareLists(a: readonly string[], b: readonly string[]): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const order = comparePaths(a[i] ?? "", b[i] ?? "");
    if (order !== 0) return order;
  }
  return a.length - b.length;
}

// A conflict's target: the path, or a JSON list of several.
const shown = (list: readonly string[]): string =>
  list.length === 1 ? (list[0] ?? "") : JSON.stringify(list);
