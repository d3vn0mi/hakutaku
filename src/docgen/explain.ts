// The explanation files an agent writes in explain/: read, never written or removed by hakutaku.
// A file is untrusted: it is opened without following a symbolic link, must be a regular file of
// at most MAX_EXPLAIN_BYTES of valid UTF-8, and starts with front matter in a fixed form:
//
//   ---
//   { "key": "<key>", "hash": "<64 hex>", "target": "<stable ID>" }
//   ---
//   <body, in Markdown>
//
// The JSON object holds only the keys hakutaku knows; key and hash are required, and the key is
// the file's name without ".md". target, the stable ID the slot is about, lets an explanation
// follow its target through a rename. A file that breaks a rule is reported, left alone, and its body never shown.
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

export const MAX_EXPLAIN_BYTES = 64 * 1024;
export const KEY = /^[a-z0-9_-]{1,120}$/;
const HASH = /^[0-9a-f]{64}$/;
const FIELDS: ReadonlySet<string> = new Set(["key", "hash", "target"]);

export interface Explanation {
  key: string;
  hash: string;
  target?: string; // a stable ID, when the file names one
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
  for (const name of names.sort(comparePaths)) {
    if (!name.endsWith(".md")) continue;
    const path = join(dir, name);
    if (lstatSync(path).isDirectory()) continue;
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
  const body = lines.slice(close + 1).join("\n");
  return target === undefined
    ? { key, hash, body }
    : { key, hash, target, body };
}
