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

// Whether a file's text, or its first bytes as text, is a manifest.json hakutaku docs wrote.
export function isDocsManifest(start: string): boolean {
  return start.startsWith(JSON_START);
}

// The bytes hasMarker needs to see.
export const MARKER_BYTES = Math.max(MARKER.length + 1, JSON_START.length);
