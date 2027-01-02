// The marker every file hakutaku docs writes starts with. hakutaku overwrites or deletes only
// files that carry it. It holds no commit and no version, so a file changes only when its content
// does. Markdown files start with MARKER as their first line; manifest.json, which JSON gives no
// comment for, starts with JSON_MARKER as its first key.

export const MARKER =
  "<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->";

export const JSON_MARKER = '"generator": "hakutaku docs"';

const JSON_START = `{\n  ${JSON_MARKER},\n`;

// A Markdown file's text: the marker line, then the body.
export function markdownFile(body: string): string {
  return `${MARKER}\n${body}`;
}

// Whether a file's text, or its first bytes as text, starts with the marker.
export function hasMarker(start: string): boolean {
  return start.startsWith(`${MARKER}\n`) || start.startsWith(JSON_START);
}

// The keys of a manifest.json hakutaku docs writes, in its order.
export const MANIFEST_KEYS: readonly string[] = [
  "generator",
  "schema",
  "hakutaku",
  "repo",
  "builtCommit",
  "contentHash",
  "levels",
  "edgeKinds",
  "brief",
  "pages",
  "slots",
  "rejectedHops",
  "moved",
  "orphans",
  "refused",
  "kept",
];
// A manifest larger than this is not read as one hakutaku docs wrote.
export const MAX_DOCS_MANIFEST_BYTES = 16 * 1024 * 1024;

// Whether bytes could be a manifest hakutaku docs wrote, checked before any is decoded: within
// MAX_DOCS_MANIFEST_BYTES, and starting as one does.
export function mayBeDocsManifest(bytes: Uint8Array): boolean {
  if (bytes.length > MAX_DOCS_MANIFEST_BYTES) return false;
  const start = new TextDecoder().decode(bytes.subarray(0, JSON_START.length));
  return start === JSON_START;
}

// What a manifest.json says it holds, when its text is one hakutaku docs writes: two-space JSON,
// as JSON.stringify writes it, of an object with exactly MANIFEST_KEYS in order, schema 1, and
// pages and a brief given as paths. Anyone can commit a file that starts like one, so nothing
// short of that counts; null otherwise.
export function parseDocsManifest(
  text: string,
): { brief: string; pages: string[]; kept: string[] } | null {
  if (!text.startsWith(JSON_START)) return null;
  if (Buffer.byteLength(text) > MAX_DOCS_MANIFEST_BYTES) return null;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  if (`${JSON.stringify(value, null, 2)}\n` !== text) return null;
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return null;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  if (
    keys.length !== MANIFEST_KEYS.length ||
    keys.some((k, i) => k !== MANIFEST_KEYS[i])
  ) {
    return null;
  }
  const { schema, brief, pages, kept } = record;
  if (
    schema !== 1 ||
    typeof brief !== "string" ||
    !Array.isArray(pages) ||
    !Array.isArray(kept) ||
    !kept.every((k) => typeof k === "string")
  ) {
    return null;
  }
  const paths: string[] = [];
  for (const page of pages) {
    const path = (page as { path?: unknown } | null)?.path;
    if (typeof path !== "string") return null;
    paths.push(path);
  }
  return { brief, pages: paths, kept: kept as string[] };
}

// The bytes hasMarker needs to see.
export const MARKER_BYTES = Math.max(MARKER.length + 1, JSON_START.length);
