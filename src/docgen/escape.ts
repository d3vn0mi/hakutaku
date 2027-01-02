// Repository text in the generated docs. Names, paths, snippets and signatures come from the
// repository and are untrusted: each output form here keeps them from breaking out of the place
// they are written into. Markdown text is backslash-escaped, code spans and fenced blocks get a
// fence longer than any backtick run inside, link targets are hakutaku's own relative paths,
// Mermaid labels are quoted with every other character written as an entity, and Mermaid node ids
// are generated, never taken from the text.

import { comparePaths } from "../model/index.js";

const LINE_BREAK = /\r\n|[\r\n\u0085\u2028\u2029]/g;
// Every control character (Unicode's Cc: C0, DEL and C1) and the bidirectional controls, which
// would show the text around them in another order than its own.
const CONTROL = /[\p{Cc}\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/gu;
const ASCII_PUNCT = /[!-/:-@[-`{-~]/g;
const LANG_INFO = /^[a-z0-9+-]*$/i;

// One line of text: each line break and tab a space, every other control and each bidirectional
// control U+FFFD.
export function clean(s: string): string {
  return s
    .replace(LINE_BREAK, " ")
    .replace(/\t/g, " ")
    .replace(CONTROL, "\uFFFD");
}

// A word GFM makes a link of, which it finds after escapes are read: one holding a scheme's "://"
// or a "www." name, or one like an address.
const AUTOLINK = /:\/\/|(^|[^\p{L}\p{N}])www\./iu;

// Whether a word holds something like an address: an "@" after its first character, and a "."
// after that "@" that is not the word's last character. One pass.
function isAddress(word: string): boolean {
  const at = word.indexOf("@", 1);
  if (at < 0) return false;
  const dot = word.indexOf(".", at + 1);
  return dot >= 0 && dot < word.length - 1;
}

// Text as Markdown inline text: cleaned, with every ASCII punctuation character
// backslash-escaped, which CommonMark allows for each of them. A word GFM would make a link of
// (a URL, a www. name, an address) is written as code instead, since GFM finds those after
// escapes are read; a pipe in it stays outside the code spans, escaped, so a table row holds.
export function text(s: string): string {
  return clean(s)
    .split(/( +)/)
    .map((word) =>
      word !== "" && (AUTOLINK.test(word) || isAddress(word))
        ? word
            .split("|")
            .map((part) => (part === "" ? "" : code(part)))
            .join("\\|")
        : word.replace(ASCII_PUNCT, (c) => `\\${c}`),
    )
    .join("");
}

function longestRun(s: string, ch: string): number {
  let longest = 0;
  let run = 0;
  for (const c of s) {
    run = c === ch ? run + 1 : 0;
    if (run > longest) longest = run;
  }
  return longest;
}

// Text as an inline code span: one line, with a fence one backtick longer than the longest run
// inside. A span padded with a space on each side when it starts or ends with a backtick, or
// starts and ends with a space, since CommonMark strips one space from each end of such a span.
export function code(s: string): string {
  const body = clean(s);
  const fence = "`".repeat(longestRun(body, "`") + 1);
  const pad =
    body.startsWith("`") ||
    body.endsWith("`") ||
    (body.startsWith(" ") && body.endsWith(" ") && body.trim() !== "");
  return pad ? `${fence} ${body} ${fence}` : `${fence}${body}${fence}`;
}

// A code span in a table cell: GFM splits a row on every unescaped pipe, inside spans too.
export function cellCode(s: string): string {
  return code(s).replace(/\|/g, "\\|");
}

// The fence for a block holding s: backticks, one more than the longest run in s, at least three.
export function fenceFor(s: string): string {
  return "`".repeat(Math.max(3, longestRun(s, "`") + 1));
}

// A fenced code block: line endings as LF, one final line break dropped, controls U+FFFD, and a
// fence nothing inside can close. lang is hakutaku's own name for the language, never repository
// text.
export function codeBlock(body: string, lang: string): string {
  if (!LANG_INFO.test(lang))
    throw new RangeError(`not a language name: ${lang}`);
  const lines = body
    .replace(/\r\n|\r/g, "\n")
    .replace(/\n$/, "")
    .replace(CONTROL, (c) => (c === "\n" || c === "\t" ? c : "\uFFFD"));
  const fence = fenceFor(lines);
  return `${fence}${lang}\n${lines}\n${fence}`;
}

// A link to a page of these docs: the label escaped, the target a relative path hakutaku made,
// each segment percent-encoded. An absolute path, a parent segment or a scheme is a bug.
export function pageLink(label: string, path: string): string {
  return `[${text(label)}](${encoded(docsPath(path))})`;
}

// A link from one docs page to another, by the path between them: both ends are paths of these
// docs, checked as pageLink checks one.
export function linkBetween(label: string, from: string, to: string): string {
  const here = docsPath(from).slice(0, -1);
  const there = docsPath(to);
  let common = 0;
  while (
    common < here.length &&
    common < there.length - 1 &&
    here[common] === there[common]
  ) {
    common += 1;
  }
  const up = here.slice(common).map(() => "..");
  return `[${text(label)}](${[...up, encoded(there.slice(common))].join("/")})`;
}

// A relative path inside the docs, as its segments; a RangeError for anything else.
function docsPath(path: string): string[] {
  const segments = path.split("/");
  if (
    path.startsWith("/") ||
    segments.some((s) => s === ".." || s === "." || s === "") ||
    (segments[0] ?? "").includes(":")
  ) {
    throw new RangeError(`not a relative docs path: ${path}`);
  }
  return segments;
}

const encoded = (segments: readonly string[]): string =>
  segments.map((s) => encodeURIComponent(s)).join("/");

// A Mermaid label, quoted: letters, digits, space and . / _ - as they are, every other character
// (quotes, brackets, %, #, <, newlines, anything beyond ASCII) as Mermaid's #<code>; entity.
export function mermaidLabel(s: string): string {
  let out = "";
  for (const c of clean(s)) {
    out += /[A-Za-z0-9 ./_-]/.test(c) ? c : `#${c.codePointAt(0)};`;
  }
  return `"${out}"`;
}

// Mermaid node ids for a set of keys: n0, n1, … in sorted key order, so the ids never hold
// repository text and the same keys get the same ids on every run.
export function nodeIds(keys: Iterable<string>): Map<string, string> {
  const sorted = [...new Set(keys)].sort(comparePaths);
  return new Map(sorted.map((k, i) => [k, `n${i}`]));
}

// A name in the brief: a JSON string of the cleaned text, in a code span, so a name written to
// read like an instruction is plainly a quoted value.
export function briefQuote(s: string): string {
  return code(JSON.stringify(clean(s)));
}
