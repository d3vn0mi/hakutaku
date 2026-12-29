// hakutaku docs: two levels of Markdown documentation for a registered repo, from its store
// alone. Facts come from the query layer the tools answer from (code_overview through runTool;
// the rules, callers and tallies from the query functions before paging), so the docs say what
// the tools say. No model call, no network, no git: the store in, files out.
import type { RepoId } from "../model/index.js";
import type { Host, ToolError } from "../tools/index.js";
import { BRIEF_PATH, briefPage } from "./brief.js";
import { code, pageLink, text } from "./escape.js";
import {
  type ExplainProblem,
  type ExplainRead,
  NO_EXPLANATIONS,
} from "./explain.js";
import { type Facts, gatherFacts } from "./facts.js";
import { flowTargets } from "./flows.js";
import { MANIFEST_PATH, manifestText } from "./manifest.js";
import { markdownFile } from "./marker.js";
import {
  FIXED_PAGES,
  type Level,
  levelOf,
  type PlannedFile,
} from "./output.js";
import { lines, type Page } from "./page.js";
import {
  dataFlowsPage,
  entryPointsPage,
  limitsPage,
  overviewPage,
  qualityPage,
} from "./pages/architecture.js";
import { componentPagePaths, componentPages } from "./pages/technical.js";
import { usagePage } from "./pages/usage.js";
import {
  type MovedExplanation,
  type OrphanExplanation,
  type RejectedHop,
  type SlotRecord,
  Slots,
  slotKey,
} from "./slots.js";

export {
  type ExplainProblem,
  type ExplainRead,
  readExplain,
} from "./explain.js";
export { MANIFEST_PATH, MANIFEST_SCHEMA } from "./manifest.js";
export {
  applyOutput,
  BRIEF_PATH,
  DEFAULT_OUT,
  EXPLAIN_DIR,
  LEVELS,
  type Level,
  levelOf,
  OutputError,
  type PlannedFile,
  resolveOutDir,
  scanOutput,
  shownPath,
} from "./output.js";
export type {
  HopRecord,
  MovedExplanation,
  OrphanExplanation,
  RejectedHop,
  SlotRecord,
  SlotStatus,
} from "./slots.js";

export interface DocsInput {
  host: Host;
  repo: RepoId;
  levels: readonly Level[];
  kept: readonly string[]; // marked pages of other levels, left in place
  explain?: ExplainRead; // the explain/ files, none when left out
  // the output directory from the repository's root, for the brief; null or left out when it is
  // not inside the checkout
  where?: string | null;
  onInternalError: (err: unknown) => void;
}

// slots: every slot of both levels, whatever levels were written, each with its page.
export type DocsOut =
  | {
      ok: true;
      files: PlannedFile[];
      builtCommit: string;
      slots: readonly SlotRecord[];
      moved: readonly MovedExplanation[];
      rejected: readonly RejectedHop[];
      orphans: readonly OrphanExplanation[];
      problems: readonly ExplainProblem[];
    }
  | { ok: false; error: ToolError };

// The pages every run writes, whatever the repo holds; the component pages come on top.

// The slots of a run: they resolve links to every page the run could write, so a link from a
// slot does not depend on the levels asked for.
export function slotsFor(facts: Facts, read: ExplainRead): Slots {
  const components = componentPagePaths(facts);
  const pages = new Set([...FIXED_PAGES, ...components.values()]);
  return new Slots(facts, read, pages, components, slotTargets(facts));
}

// Every slot of both levels, as the pages place them.
function slotTargets(facts: Facts) {
  return [
    { kind: "summary" as const, target: `${facts.repo}:` },
    ...flowTargets(facts).map((target) => ({
      kind: "data-flow" as const,
      target,
    })),
    ...facts.components.map((c) => ({
      kind: "summary" as const,
      target: c.id,
    })),
  ];
}

export function buildDocs(input: DocsInput): DocsOut {
  const gathered = gatherFacts(input.host, input.repo, input.onInternalError);
  if (!gathered.ok) return gathered;
  const { facts } = gathered;
  const read = input.explain ?? NO_EXPLANATIONS;
  const slots = slotsFor(facts, read);
  // every page is built, so every slot is known, then only the levels asked for are written
  const built = levelPages(facts, slots);
  const planned = slotTargets(facts)
    .map((t) => slotKey(t.kind, t.target))
    .sort();
  const rendered = slots
    .all()
    .map((s) => s.key)
    .sort();
  if (JSON.stringify(planned) !== JSON.stringify(rendered)) {
    throw new Error("the pages place other slots than slotTargets plans");
  }
  const pages = built.filter((p) => {
    const level = levelOf(p.path);
    return level === null || input.levels.includes(level);
  });
  const all = [indexPage(facts, pages, input.kept), ...pages];
  const files: PlannedFile[] = all.map((p) => ({
    path: p.path,
    content: markdownFile(p.body),
  }));
  // the brief covers the slots of both levels, so its bytes do not depend on the levels written
  const brief = briefPage({
    repo: facts.repo,
    slots: slots.all(),
    rejected: slots.rejected(),
    orphans: slots.orphans(),
    problems: read.problems,
    moved: slots.moved(),
    where: input.where ?? null,
  });
  files.push({ path: BRIEF_PATH, content: markdownFile(brief.body) });
  // the index is the one file that names the commit: it is hashed as it would be at any commit
  const anyCommit = indexPage(
    { ...facts, builtCommit: "<commit>" },
    pages,
    input.kept,
  );
  files.push({
    path: MANIFEST_PATH,
    content: manifestText({
      repo: facts.repo,
      builtCommit: facts.builtCommit,
      levels: input.levels,
      kept: input.kept,
      pages: all,
      slots: slots.all(),
      rejected: slots.rejected(),
      moved: slots.moved(),
      orphans: slots.orphans(),
      problems: read.problems,
      hashed: files.map((f) =>
        f.path === anyCommit.path
          ? { path: f.path, content: markdownFile(anyCommit.body) }
          : f,
      ),
    }),
  });
  return {
    ok: true,
    files,
    builtCommit: facts.builtCommit,
    slots: slots.all(),
    moved: slots.moved(),
    rejected: slots.rejected(),
    orphans: slots.orphans(),
    problems: read.problems,
  };
}

// Every page of both levels, in reading order.
function levelPages(facts: Facts, slots: Slots): Page[] {
  return [
    overviewPage(facts, slots),
    entryPointsPage(facts),
    dataFlowsPage(facts, slots),
    qualityPage(facts),
    limitsPage(facts),
    usagePage(facts),
    ...componentPages(facts, slots),
  ];
}

const LEVEL_TITLE: Record<Level, string> = {
  architecture: "Architecture",
  technical: "Technical reference",
};

function indexPage(
  facts: Facts,
  pages: readonly Page[],
  kept: readonly string[],
): Page {
  const title = `Documentation of ${facts.repo}`;
  const sections: string[] = [];
  for (const level of ["architecture", "technical"] as const) {
    const own = pages.filter((p) => levelOf(p.path) === level);
    if (own.length === 0) continue;
    sections.push(
      `## ${LEVEL_TITLE[level]}`,
      "",
      ...own.map((p) => `- ${pageLink(p.title, p.path)}`),
      "",
    );
  }
  if (kept.length > 0) {
    sections.push(
      "## From an earlier run",
      "",
      "These files carry hakutaku's marker and sit where an earlier run of another level would have written its pages. This run did not write them, bring them up to date or check them, so they are named here, not linked:",
      "",
      ...kept.map((path) => `- ${code(path)}`),
      "",
    );
  }
  const body = lines(
    `# ${text(title)}`,
    "",
    `Written by hakutaku from its map of commit ${code(facts.builtCommit)}. The facts on these pages come from that map. A section marked as inferred was written by a model from the code, and should be checked; ${pageLink("the brief", BRIEF_PATH)} asks an agent for the sections still to write.`,
    "",
    sections,
  );
  return { path: "README.md", title, body, diagrams: [] };
}
