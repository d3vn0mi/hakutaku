// The Markdown subset an explanation is written out in. An explanation file was written by a model
// that read untrusted text, and anyone can commit one, so it is never passed through: it is
// parsed and written again from paragraphs, flat lists, headings lowered under the slot's own,
// emphasis, inline code, fenced code and the links the docs resolve. Anything else (raw HTML,
// images, other links, block quotes, tables, rules) comes out as escaped text, and a bare URL or
// address as code, so a reader's renderer cannot make a link of it. Every scan stops at the next
// delimiter or bracket, or remembers that it failed, so the work grows about linearly with the
// text.
import { code, codeBlock, text } from "./escape.js";

export interface SubsetOptions {
  // The heading level of the slot; the explanation's headings go below it, down to 6.
  headingLevel: number;
  // The Markdown link for a label and a target the docs resolve (one of their pages, or a
  // stable ID), or null for any other target, which is then written as text.
  link: (label: string, target: string) => string | null;
}

type Block =
  | { kind: "para"; text: string }
  | { kind: "heading"; depth: number; text: string }
  | { kind: "item"; ordered: boolean; text: string }
  | { kind: "code"; lang: string; body: string[] };

// Controls and bidirectional controls; normalise keeps the line feed and the tab.
const CONTROL = /[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}(#{1,6})(?=[ \t]|$)/;
const ITEM = /^[ \t]*([-*+]|\d{1,9}[.)])[ \t]+(\S.*)$/;
const EMPTY_ITEM = /^[ \t]*([-*+]|\d{1,9}[.)])[ \t]*$/;
// The languages a fenced block keeps: names renderers only highlight. Any other info string,
// such as mermaid, math or geojson, which renderers draw as live content, is dropped.
const LANGS: ReadonlySet<string> = new Set([
  "bash",
  "c",
  "cpp",
  "csharp",
  "css",
  "diff",
  "dockerfile",
  "go",
  "graphql",
  "html",
  "ini",
  "java",
  "javascript",
  "js",
  "json",
  "jsx",
  "kotlin",
  "lua",
  "makefile",
  "markdown",
  "php",
  "python",
  "py",
  "ruby",
  "rust",
  "scala",
  "sh",
  "shell",
  "sql",
  "swift",
  "text",
  "toml",
  "ts",
  "tsx",
  "typescript",
  "xml",
  "yaml",
  "yml",
]);
const PUNCT = /^[!-/:-@[-`{-~]$/;
const WORD = /^[\p{L}\p{N}]$/u;
// What a GFM renderer turns into a link by itself: a scheme with "//", "www.", or an address.
const AUTOLINK = /:\/\/|(^|[^\p{L}\p{N}])www\./iu;
// The depth of emphasis inside emphasis.
const MAX_DEPTH = 3;

export function renderSubset(body: string, opts: SubsetOptions): string {
  const blocks = parse(normalise(body));
  const out: string[] = [];
  let number = 0;
  let previous: Block | null = null;
  for (const block of blocks) {
    const sameList =
      previous !== null &&
      previous.kind === "item" &&
      block.kind === "item" &&
      previous.ordered === block.ordered;
    if (out.length > 0) out.push(sameList ? "\n" : "\n\n");
    number = sameList ? number + 1 : 1;
    out.push(blockText(block, opts, number));
    previous = block;
  }
  return out.join("");
}

// Each line of md inside one block quote, an empty line as ">".
export function quoted(md: string): string {
  return md
    .split("\n")
    .map((line) => (line === "" ? ">" : `> ${line}`))
    .join("\n");
}

function normalise(body: string): string[] {
  return body
    .replace(/\r\n?/g, "\n")
    .replace(/[\u2028\u2029]/g, " ")
    .replace(CONTROL, (c) => (c === "\n" || c === "\t" ? c : "\uFFFD"))
    .split("\n");
}

function parse(lines: readonly string[]): Block[] {
  const blocks: Block[] = [];
  let open: Extract<Block, { kind: "para" | "item" }> | null = null;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = FENCE.exec(line);
    if (fence !== null && !(fence[1][0] === "`" && fence[2].includes("`"))) {
      const mark = fence[1];
      const info = fence[2].trim();
      const close = new RegExp(`^ {0,3}${mark[0]}{${mark.length},}[ \\t]*$`);
      const body: string[] = [];
      i += 1;
      while (i < lines.length && !close.test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1; // the closing fence, or past the end
      const lang = info.toLowerCase();
      blocks.push({ kind: "code", lang: LANGS.has(lang) ? lang : "", body });
      open = null;
      continue;
    }
    i += 1;
    if (line.trim() === "") {
      open = null;
      continue;
    }
    const heading = HEADING.exec(line);
    const title =
      heading === null ? "" : headingText(line.slice(heading[0].length));
    if (heading !== null && title !== "") {
      blocks.push({ kind: "heading", depth: heading[1].length, text: title });
      open = null;
      continue;
    }
    const item = ITEM.exec(line);
    if (item !== null) {
      open = {
        kind: "item",
        ordered: /\d/.test(item[1]),
        text: item[2].trim(),
      };
      blocks.push(open);
      continue;
    }
    if (EMPTY_ITEM.test(line)) {
      open = null;
      continue;
    }
    if (open !== null) {
      open.text += ` ${line.trim()}`;
      continue;
    }
    open = { kind: "para", text: line.trim() };
    blocks.push(open);
  }
  return blocks;
}

// A heading's text: trimmed, without a closing run of "#" that follows a space or tab, or that
// is the whole text. Scanned from the end, so it takes one pass.
function headingText(rest: string): string {
  const s = rest.trim();
  let i = s.length;
  while (i > 0 && s[i - 1] === "#") i -= 1;
  if (i === 0) return "";
  if (i < s.length && (s[i - 1] === " " || s[i - 1] === "\t")) {
    return s.slice(0, i).trim();
  }
  return s;
}

function blockText(block: Block, opts: SubsetOptions, number: number): string {
  switch (block.kind) {
    case "code":
      return codeBlock(block.body.join("\n"), block.lang);
    case "heading": {
      const level = Math.min(6, opts.headingLevel + block.depth);
      return `${"#".repeat(level)} ${inline(block.text, opts, 0)}`;
    }
    case "item":
      return `${block.ordered ? `${number}.` : "-"} ${inline(block.text, opts, 0)}`;
    case "para":
      return inline(block.text, opts, 0);
  }
}

function inline(s: string, opts: SubsetOptions, depth: number): string {
  let out = "";
  let plain = "";
  // Two code spans side by side would make one run of backticks, so a space parts them.
  const add = (piece: string) => {
    if (out.endsWith("`") && piece.startsWith("`")) out += " ";
    out += piece;
  };
  const flush = () => {
    add(prose(plain));
    plain = "";
  };
  const noCloser = new Set<number>(); // code span lengths with no closing run left
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === "\\" && i + 1 < s.length && PUNCT.test(s[i + 1])) {
      plain += s[i + 1];
      i += 2;
      continue;
    }
    if (c === "`") {
      let n = 0;
      while (s[i + n] === "`") n += 1;
      const end = noCloser.has(n) ? -1 : closingRun(s, i + n, n);
      if (end < 0) {
        noCloser.add(n);
        plain += s.slice(i, i + n);
        i += n;
        continue;
      }
      let content = s.slice(i + n, end);
      if (
        content.length > 1 &&
        content.startsWith(" ") &&
        content.endsWith(" ") &&
        content.trim() !== ""
      ) {
        content = content.slice(1, -1);
      }
      if (content.trim() === "") plain += s.slice(i, end + n);
      else {
        flush();
        add(code(content));
      }
      i = end + n;
      continue;
    }
    if (c === "!" && s[i + 1] === "[") {
      const image = linkAt(s, i + 1);
      if (image !== null) {
        plain += s.slice(i, image.end);
        i = image.end;
        continue;
      }
    }
    if (c === "[") {
      const found = linkAt(s, i);
      if (found !== null) {
        const md = opts.link(found.label, found.target);
        if (md === null) plain += s.slice(i, found.end);
        else {
          flush();
          add(md);
        }
        i = found.end;
        continue;
      }
    }
    if ((c === "*" || c === "_") && depth < MAX_DEPTH) {
      const em = emphasisAt(s, i);
      if (em !== null) {
        flush();
        add(`${em.mark}${inline(em.inner, opts, depth + 1)}${em.mark}`);
        i = em.end;
        continue;
      }
    }
    plain += c;
    i += 1;
  }
  flush();
  return out;
}

// The start of the first run of exactly n backticks from `from`, or -1.
function closingRun(s: string, from: number, n: number): number {
  const run = "`".repeat(n);
  let j = from;
  while (j < s.length) {
    const k = s.indexOf(run, j);
    if (k < 0) return -1;
    let m = k;
    while (s[m] === "`") m += 1;
    if (m - k === n) return k;
    j = m;
  }
  return -1;
}

// [label](target) at i, with no bracket in the label and no space or parenthesis in the target.
function linkAt(
  s: string,
  i: number,
): { label: string; target: string; end: number } | null {
  let j = i + 1;
  while (j < s.length && s[j] !== "]" && s[j] !== "[") j += 1;
  if (s[j] !== "]" || s[j + 1] !== "(") return null;
  let k = j + 2;
  while (k < s.length && !/[\s()<>]/.test(s[k])) k += 1;
  if (s[k] !== ")" || k === j + 2) return null;
  return { label: s.slice(i + 1, j), target: s.slice(j + 2, k), end: k + 1 };
}

// Emphasis at i: ** or __ for strong, * or _ for emphasis, closed by the next same mark, with
// text inside that neither starts nor ends with a space. An underscore inside a word is not one.
function emphasisAt(
  s: string,
  i: number,
): { mark: string; inner: string; end: number } | null {
  const c = s[i];
  if (c === "_" && i > 0 && WORD.test(s[i - 1])) return null;
  const strong = s[i + 1] === c;
  const width = strong ? 2 : 1;
  const mark = c.repeat(width);
  const k = s.indexOf(mark, i + width);
  if (k < 0) return null;
  const inner = s.slice(i + width, k);
  if (inner === "" || /^\s|\s$/.test(inner)) return null;
  if (!strong && s[k + 1] === c) return null;
  if (c === "_" && k + width < s.length && WORD.test(s[k + width])) return null;
  return {
    mark: c === "_" ? mark.replace(/_/g, "*") : mark,
    inner,
    end: k + width,
  };
}

// Plain text, escaped, with each word a renderer would make a link of written as code.
// Plain text as the subset writes a paragraph's words: escaped, with every word GFM would turn
// into a link (a URL, a www. name, an address) written as code, since GFM finds those after
// escapes are read. For model text outside a paragraph, such as a hop's note.
export const plainProse = (s: string): string => prose(s);

function prose(s: string): string {
  return s
    .split(/(\s+)/)
    .map((word) =>
      word !== "" && (AUTOLINK.test(word) || isAddress(word))
        ? code(word)
        : text(word),
    )
    .join("");
}

// Whether a word holds something like an address: an "@" after its first character, and a "."
// after that "@" that is not the word's last character. One pass.
function isAddress(word: string): boolean {
  const at = word.indexOf("@", 1);
  if (at < 0) return false;
  const dot = word.indexOf(".", at + 1);
  return dot >= 0 && dot < word.length - 1;
}
