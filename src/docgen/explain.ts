// The explanation files an agent writes in explain/: read, never written or removed by hakutaku.
// A file is untrusted: it is opened without following a symbolic link, must be a regular file of
// at most MAX_EXPLAIN_BYTES of valid UTF-8, and starts with front matter in a fixed form:
//
//   ---
//   { "key": "<key>", "hash": "<64 hex>", "target": "<stable ID>", "hops": [...] }
//   ---
//   <body, in Markdown>
//
// The JSON object holds only the keys hakutaku knows; key and hash are required, and the key is
// the file's name without ".md". target, the stable ID the slot is about, lets an explanation
// follow its target through a rename. hops, in a data-flow explanation only, is a list of at
// most MAX_HOPS objects { "from": "<stable ID>", "to": "<stable ID>", "note": "<plain text>" };
// they are checked against the store on every run, not here. A file that breaks a rule is reported, left alone, and its body never shown.
import {
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  openSync,
  readdirSync,
  readSync,
} from "node:fs";
import { join } from "node:path";
import { comparePaths, parseId } from "../model/index.js";
import { SLOT_KINDS, slotKey } from "./slots.js";

export const MAX_EXPLAIN_BYTES = 64 * 1024;
export const KEY = /^[a-z0-9_-]{1,120}$/;
const HASH = /^[0-9a-f]{64}$/;
const FIELDS: ReadonlySet<string> = new Set(["key", "hash", "target", "hops"]);
const HOP_FIELDS: ReadonlySet<string> = new Set(["from", "to", "note"]);
export const MAX_HOPS = 64;
// The explain files read in one run, in name order; a repository can commit any number.
export const MAX_EXPLAIN_FILES = 2048;
export const MAX_NOTE = 280; // characters, once its spaces are collapsed
const MAX_HOP_ID = 1024;
// A control or bidirectional formatting character, once a note's white space is collapsed.
const NOTE_CONTROL = /[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/u;

// One step of a data flow, as the agent wrote it.
export interface Hop {
  from: string;
  to: string;
  note: string;
}

export interface Explanation {
  key: string;
  hash: string;
  target?: string; // a stable ID, when the file names one
  hops?: Hop[]; // a data-flow explanation's steps, unchecked
  body: string;
}

export interface ExplainProblem {
  file: string; // its name in explain/
  reason: string;
}

export interface ExplainRead {
  explanations: Map<string, Explanation>; // by key
  problems: ExplainProblem[]; // in file name order
}

export const NO_EXPLANATIONS: ExplainRead = Object.freeze({
  explanations: new Map(),
  problems: [],
}) as ExplainRead;

// Every explanation in dir, which is explain/ and was checked to be a directory; nothing when
// it does not exist. Files that do not end in ".md" and subdirectories are passed over.
export function readExplain(dir: string): ExplainRead {
  let names: string[];
  try {
    names = readdirSync(dir);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { explanations: new Map(), problems: [] };
    }
    throw error;
  }
  const explanations = new Map<string, Explanation>();
  const problems: ExplainProblem[] = [];
  const candidates = names.filter((n) => n.endsWith(".md")).sort(comparePaths);
  let taken = 0;
  for (const [i, name] of candidates.entries()) {
    const path = join(dir, name);
    if (lstatSync(path).isDirectory()) continue;
    if (taken === MAX_EXPLAIN_FILES) {
      const rest = candidates.length - i - 1;
      problems.push({
        file: name,
        reason: `past the first ${MAX_EXPLAIN_FILES} files, so it and the ${rest} after it are not read`,
      });
      break;
    }
    taken += 1;
    const read = readOne(path);
    const out = typeof read === "string" ? read : parseExplain(name, read);
    if (typeof out === "string") problems.push({ file: name, reason: out });
    else explanations.set(out.key, out);
  }
  return { explanations, problems };
}

// The file's bytes, or why they are refused.
function readOne(path: string): Uint8Array | string {
  if (lstatSync(path).isSymbolicLink()) return "a symbolic link";
  let fd: number;
  try {
    fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ELOOP") return "a symbolic link";
    return `not readable (${code ?? "error"})`;
  }
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile()) return "not a regular file";
    if (stat.size > MAX_EXPLAIN_BYTES) {
      return `larger than ${MAX_EXPLAIN_BYTES} bytes`;
    }
    const buffer = Buffer.alloc(MAX_EXPLAIN_BYTES + 1);
    let size = 0;
    while (size < buffer.length) {
      const n = readSync(fd, buffer, size, buffer.length - size, null);
      if (n === 0) break;
      size += n;
    }
    if (size > MAX_EXPLAIN_BYTES)
      return `larger than ${MAX_EXPLAIN_BYTES} bytes`;
    return buffer.subarray(0, size);
  } finally {
    closeSync(fd);
  }
}

// An explanation from a file's name and bytes, or why it is refused.
export function parseExplain(
  name: string,
  bytes: Uint8Array,
): Explanation | string {
  let content: string;
  try {
    content = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return "not valid UTF-8";
  }
  const lines = content.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (lines[0] !== "---") return 'the front matter must open with a line "---"';
  const close = lines.indexOf("---", 1);
  if (close < 0) return 'the front matter must close with a line "---"';
  let front: unknown;
  try {
    front = JSON.parse(lines.slice(1, close).join("\n"));
  } catch {
    return "the front matter is not JSON";
  }
  if (typeof front !== "object" || front === null || Array.isArray(front)) {
    return "the front matter is not a JSON object";
  }
  const fields = front as Record<string, unknown>;
  for (const field of Object.keys(fields)) {
    if (!FIELDS.has(field)) return `the front matter has an unknown field`;
  }
  const key = Object.hasOwn(fields, "key") ? fields.key : undefined;
  const hash = Object.hasOwn(fields, "hash") ? fields.hash : undefined;
  if (typeof key !== "string" || !KEY.test(key)) {
    return "the front matter's key is missing or malformed";
  }
  if (`${key}.md` !== name)
    return "the front matter's key is not the file's name";
  if (typeof hash !== "string" || !HASH.test(hash)) {
    return "the front matter's hash is not 64 lowercase hex characters";
  }
  const target = Object.hasOwn(fields, "target") ? fields.target : undefined;
  if (
    target !== undefined &&
    (typeof target !== "string" || parseId(target) === null)
  ) {
    return "the front matter's target is not a stable ID";
  }
  // a target must be the one its key was made from, so it cannot steer a rename into another slot
  if (typeof target === "string") {
    const kind = SLOT_KINDS.find((k) => key.startsWith(`${k}-`));
    if (kind === undefined || slotKey(kind, target) !== key) {
      return "the front matter's target does not have this key";
    }
  }
  let hops: Hop[] | undefined;
  if (Object.hasOwn(fields, "hops")) {
    if (!key.startsWith("data-flow-"))
      return "only a data-flow explanation has hops";
    const read = hopsOf(fields.hops);
    if (typeof read === "string") return read;
    hops = read;
  }
  const body = lines.slice(close + 1).join("\n");
  return {
    key,
    hash,
    ...(target === undefined ? {} : { target: target as string }),
    ...(hops === undefined ? {} : { hops }),
    body,
  };
}

function hopsOf(value: unknown): Hop[] | string {
  if (!Array.isArray(value)) return "the front matter's hops is not a list";
  if (value.length > MAX_HOPS)
    return `the front matter has more than ${MAX_HOPS} hops`;
  const hops: Hop[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return "a hop is not a JSON object";
    }
    const fields = item as Record<string, unknown>;
    for (const field of Object.keys(fields)) {
      if (!HOP_FIELDS.has(field)) return "a hop has an unknown field";
    }
    const own = (f: string) =>
      Object.hasOwn(fields, f) ? fields[f] : undefined;
    const from = own("from");
    const to = own("to");
    const note = own("note");
    if (
      typeof from !== "string" ||
      typeof to !== "string" ||
      from.length > MAX_HOP_ID ||
      to.length > MAX_HOP_ID
    ) {
      return "a hop's from and to must be IDs, as text";
    }
    if (typeof note !== "string") return "a hop has no note";
    const collapsed = note.replace(/\s+/g, " ").trim();
    if (NOTE_CONTROL.test(collapsed))
      return "a hop's note holds a control character";
    if (collapsed.length > MAX_NOTE) {
      return `a hop's note is longer than ${MAX_NOTE} characters`;
    }
    hops.push({ from, to, note: collapsed });
  }
  return hops;
}
