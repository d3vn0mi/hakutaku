// Directory names for the pages of components, and later for explanation files: lowercase ASCII
// letters, digits, "_" and "-", so the same name works on every file system, including those
// that ignore case and Windows, which reserves device names such as CON whatever follows a dot.
// A name depends only on the path it stands for and on the paths it collides with, so it does
// not change while other components come and go.
import { createHash } from "node:crypto";

const MAX = 64;
const HASH = 8;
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
  for (const [base, group] of byBase) {
    for (const path of group) {
      out.set(path, group.length === 1 ? base : hashed(base, path));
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

function hashed(base: string, path: string): string {
  const hash = createHash("sha256").update(path).digest("hex").slice(0, HASH);
  // two hyphens, which slugBase never writes, so no path's own name can be a hashed one
  return `${trim(base.slice(0, MAX - HASH - 2))}--${hash}`;
}

const trim = (s: string): string => s.replace(/^-+|-+$/g, "");
