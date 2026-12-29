// What the docs say about calls: code_callers' answer for a definition, with the tool's own
// defaults so the docs count what the tool counts, read once per definition and run; and the
// first test that calls a definition, with the lines around the call as the map stores them.
import { parseId } from "../model/index.js";
import { queryCallers } from "../query/callers.js";
import type { QueryCtx } from "../query/ctx.js";
import { sourceLines } from "../query/source.js";
import type { DefInfo, FileInfo } from "../query/store-index.js";
import type { CallersAnswer } from "../tools/index.js";
import type { Facts } from "./facts.js";

// code_callers' defaults: bound and scoped calls, direct, tests included.
const CALLER_ARGS = {
  scope: "direct",
  include_tests: true,
  depth: 1,
  limit: 200,
} as const;

// The lines an example shows before and after its call.
const BEFORE = 2;
const AFTER = 4;

const answers = new WeakMap<Facts, Map<number, CallersAnswer>>();

export function callersOf(facts: Facts, def: DefInfo): CallersAnswer {
  let held = answers.get(facts);
  if (held === undefined) {
    held = new Map();
    answers.set(facts, held);
  }
  let answer = held.get(def.id);
  if (answer === undefined) {
    const ctx: QueryCtx = {
      repo: facts.repo,
      builtCommit: facts.builtCommit,
      stale: false,
      snippets: false,
    };
    const out = queryCallers(
      facts.store,
      {
        repo: facts.repo,
        symbol: facts.ix.idOfDef(def.id),
        labels: ["bound", "scoped"],
        ...CALLER_ARGS,
      },
      ctx,
    );
    if (!out.ok) throw new Error(`code_callers failed: ${out.error.message}`);
    answer = out.answer;
    held.set(def.id, answer);
  }
  return answer;
}

export interface TestExample {
  file: FileInfo; // the test file
  line: number; // the call's line
  lines: string; // the lines around it, joined with "\n"
}

// The first test, in code_callers' order, that calls def at a line the map stores; null when
// none does, or when the page may not quote source lines.
export function testExample(facts: Facts, def: DefInfo): TestExample | null {
  if (!facts.snippets) return null;
  const { ix, store } = facts;
  for (const caller of callersOf(facts, def).callers) {
    if (!caller.test) continue;
    const ref = parseId(caller.file);
    const file =
      ref !== null && ref.kind === "file"
        ? ix.fileByPath.get(ref.path)
        : undefined;
    const site = caller.sites[0];
    if (file === undefined || !file.hasSource || site === undefined) continue;
    const source = sourceLines(store, file.id);
    if (source === null || site.line > source.length) continue;
    const from = Math.max(1, site.line - BEFORE);
    const to = Math.min(source.length, site.line + AFTER);
    return {
      file,
      line: site.line,
      lines: source.slice(from - 1, to).join("\n"),
    };
  }
  return null;
}

// Why a page quotes no source line, or null when it may.
export function noSnippets(facts: Facts): string | null {
  if (facts.store.meta.noSource) return "the map stores no source text";
  if (!facts.snippets) return "snippets are off for this repo";
  return null;
}
