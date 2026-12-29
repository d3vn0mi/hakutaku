// hakutaku docs: two levels of Markdown documentation for a registered repo, from its store
// alone. Facts come from the query layer the tools answer from (code_overview through runTool;
// the rules, callers and tallies from the query functions before paging), so the docs say what
// the tools say. No model call, no network, no git: the store in, files out.
import type { RepoId } from "../model/index.js";
import type { Host, ToolError } from "../tools/index.js";
import { HAKUTAKU_VERSION } from "../version.js";
import { code, pageLink, text } from "./escape.js";
import { type Facts, gatherFacts } from "./facts.js";
import { JSON_MARKER, markdownFile } from "./marker.js";
import { type Level, levelOf, type PlannedFile } from "./output.js";
import { lines, type Page } from "./page.js";
import {
  dataFlowsPage,
  entryPointsPage,
  limitsPage,
  overviewPage,
  qualityPage,
} from "./pages/architecture.js";
import { componentPages } from "./pages/technical.js";
import { usagePage } from "./pages/usage.js";

export {
  applyOutput,
  DEFAULT_OUT,
  LEVELS,
  type Level,
  OutputError,
  type PlannedFile,
  resolveOutDir,
  scanOutput,
  shownPath,
} from "./output.js";

export const MANIFEST_SCHEMA = 1;

export interface DocsInput {
  host: Host;
  repo: RepoId;
  levels: readonly Level[];
  kept: readonly string[]; // marked pages of other levels, left in place
  onInternalError: (err: unknown) => void;
}

export type DocsOut =
  | { ok: true; files: PlannedFile[]; builtCommit: string }
  | { ok: false; error: ToolError };

export function buildDocs(input: DocsInput): DocsOut {
  const gathered = gatherFacts(input.host, input.repo, input.onInternalError);
  if (!gathered.ok) return gathered;
  const { facts } = gathered;
  const pages = levelPages(facts).filter((p) => {
    const level = levelOf(p.path);
    return level === null || input.levels.includes(level);
  });
  const all = [indexPage(facts, pages, input.kept), ...pages];
  const files: PlannedFile[] = all.map((p) => ({
    path: p.path,
    content: markdownFile(p.body),
  }));
  files.push({
    path: "manifest.json",
    content: manifestText(input, facts.builtCommit, all),
  });
  return { ok: true, files, builtCommit: facts.builtCommit };
}

// Every page of both levels, in reading order.
function levelPages(facts: Facts): Page[] {
  return [
    overviewPage(facts),
    entryPointsPage(facts),
    dataFlowsPage(facts),
    qualityPage(facts),
    limitsPage(facts),
    usagePage(facts),
    ...componentPages(facts),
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
      "These pages were written by an earlier run of another level, and were not brought up to date by this one:",
      "",
      ...kept.map((path) => `- ${pageLink(path, path)}`),
      "",
    );
  }
  const body = lines(
    `# ${text(title)}`,
    "",
    `Written by hakutaku from its map of commit ${code(facts.builtCommit)}. The facts on these pages come from that map. A section marked as inferred was written by a model from the code, and should be checked.`,
    "",
    sections,
  );
  return { path: "README.md", title, body, diagrams: [] };
}

function manifestText(
  input: DocsInput,
  builtCommit: string,
  pages: readonly Page[],
): string {
  const manifest = {
    generator: "hakutaku docs",
    schema: MANIFEST_SCHEMA,
    hakutaku: HAKUTAKU_VERSION,
    repo: input.repo,
    builtCommit,
    levels: [...input.levels],
    pages: pages.map((p) => ({
      path: p.path,
      level: levelOf(p.path),
      title: p.title,
    })),
    kept: [...input.kept],
  };
  const out = `${JSON.stringify(manifest, null, 2)}\n`;
  if (!out.startsWith(`{\n  ${JSON_MARKER},\n`)) {
    throw new Error("the manifest must start with the marker");
  }
  return out;
}
