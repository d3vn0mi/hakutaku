// hakutaku docs: two levels of Markdown documentation for a registered repo, from its store
// alone. Facts come through runTool, as `hakutaku query` gives them, so the docs say what the
// tools say. No model call, no network, no git: the store in, files out.
import type { RepoId } from "../model/index.js";
import {
  type Host,
  type OverviewRepoAnswer,
  runTool,
  type ToolError,
} from "../tools/index.js";
import { HAKUTAKU_VERSION } from "../version.js";
import { code, text } from "./escape.js";
import { JSON_MARKER, markdownFile } from "./marker.js";
import { type Level, levelOf, type PlannedFile } from "./output.js";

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

interface Page {
  path: string;
  title: string;
  body: string;
}

export function buildDocs(input: DocsInput): DocsOut {
  const overview = runTool(
    input.host,
    null,
    "code_overview",
    { repo: input.repo },
    input.onInternalError,
  );
  if (!overview.ok) return { ok: false, error: overview.error };
  const repo = overview.answer as OverviewRepoAnswer;
  const pages: Page[] = [indexPage(input.repo, repo)];
  const files: PlannedFile[] = pages.map((p) => ({
    path: p.path,
    content: markdownFile(p.body),
  }));
  files.push({
    path: "manifest.json",
    content: manifestText(input, repo.builtCommit, pages),
  });
  return { ok: true, files, builtCommit: repo.builtCommit };
}

function indexPage(id: RepoId, repo: OverviewRepoAnswer): Page {
  const title = `Documentation of ${id}`;
  const body = [
    `# ${text(title)}`,
    "",
    `Written by hakutaku from its map of commit ${code(repo.builtCommit)}. The facts on these pages come from that map. A section marked as inferred was written by a model from the code, and should be checked.`,
    "",
  ].join("\n");
  return { path: "README.md", title, body };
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
