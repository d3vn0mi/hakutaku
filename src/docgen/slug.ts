// Directory names for the pages of components, and later for explanation files: lowercase ASCII
// letters, digits, "_" and "-", so the same name works on every file system, including those
// that ignore case and Windows, which reserves device names such as CON whatever follows a dot.
// A name depends only on the path it stands for and on the paths it collides with, so it does
// not change while other components come and go.
import { createHash } from "node:crypto";

const MAX = 64;
// The hash lengths a colliding group tries in turn: 8 hex digits, then longer, should a crafted
// pair of paths share the first ones.
const HASHES = [8, 16, 32] as const;
const RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/;

// One name per path: its base name, or, for every path whose base name another path shares,
// the base name, two hyphens and a hash of the path. A base name never holds two hyphens in a
// row, so a hashed name cannot meet another path's own.
export function slugs(paths: Iterable<string>): Map<string, string> {
  const byBase = new Map<string, string[]>();
  for (const path of new Set(paths)) {
    const base = slugBase(path);
    const group = byBase.get(base);
    if (group === undefined) byBase.set(base, [path]);
    else group.push(path);
  }
  const out = new Map<string, string>();
  const baseOf = new Map<string, string>();
  for (const [base, group] of byBase) {
    for (const path of group) {
      baseOf.set(path, base);
      out.set(path, group.length === 1 ? base : hashed(base, path, HASHES[0]));
    }
  }
  // A hashed name keeps only the start of its base, so two can meet, within a group or across
  // groups, when a crafted pair of paths shares the first digits of its hash. Each name taken
  // more than once is made again with a longer hash, the same whatever order the paths come in.
  for (const length of HASHES.slice(1)) {
    const users = new Map<string, number>();
    for (const name of out.values())
      users.set(name, (users.get(name) ?? 0) + 1);
    const clashing = [...out].filter(([, name]) => (users.get(name) ?? 0) > 1);
    if (clashing.length === 0) break;
    for (const [path] of clashing) {
      out.set(path, hashed(baseOf.get(path) ?? "", path, length));
    }
  }
  const taken = new Map<string, string>();
  for (const [path, slug] of out) {
    const other = taken.get(slug);
    if (other !== undefined) {
      throw new Error(`two components get the name ${slug}: ${other}, ${path}`);
    }
    taken.set(slug, path);
  }
  return out;
}

// A path's readable name: lowercase letters, digits, "_" and "-", "root" for the top level and
// "component" when nothing is left, a Windows device name suffixed.
export function slugBase(path: string): string {
  const bare = path.replace(/\/+$/, "");
  if (bare === "" || bare === ".") return "root";
  let s = "";
  for (const c of bare) s += /[A-Za-z0-9_]/.test(c) ? c.toLowerCase() : "-";
  s = trim(s.replace(/-+/g, "-").slice(0, MAX));
  if (s === "") return "component";
  return RESERVED.test(s) ? `${s}-dir` : s;
}

function hashed(base: string, path: string, length: number): string {
  const hash = createHash("sha256").update(path).digest("hex").slice(0, length);
  // two hyphens, which slugBase never writes, so no path's own name can be a hashed one
  return `${trim(base.slice(0, MAX - length - 2))}--${hash}`;
}

const trim = (s: string): string => s.replace(/^-+|-+$/g, "");
