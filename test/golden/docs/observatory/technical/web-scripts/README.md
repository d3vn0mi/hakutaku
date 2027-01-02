<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/scripts/`

`web/scripts/` holds 2 production files and 0 test files, 39 lines in all. 1 of its files is in the core set, and 1 is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-scripts-785b220a.md` against the source hash `85a32dcf1d99049b5ee52d31b238e061b15c11748e8ecef699566b2ab3595070`.*

## Neighbourhood

No production file of another component imports its files, or is imported by them.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/scripts/build-catalog.mjs` | 28 | 68 | 0 | yes |
| `web/scripts/run-tests.mjs` | 11 | 69 | 0 | no |

It holds no test file.

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `web/scripts/build-catalog.mjs` | `script` | `web/package.json` line 13 |

## Definitions

Its 4 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `parseRow`

A function in `web/scripts/build-catalog.mjs` at line 7, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 1 bound, 0 scoped. The strongest: `buildCatalog` in `web/scripts/build-catalog.mjs` (bound).
- It calls no definition the map binds.

### `buildCatalog`

A function in `web/scripts/build-catalog.mjs` at line 17, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 1 bound, 0 scoped. The strongest: `stars` in `web/scripts/build-catalog.mjs` (bound).
- Calls 1 definition at 1 site: `parseRow` in `web/scripts/build-catalog.mjs` (bound).

### `stars`

A constant in `web/scripts/build-catalog.mjs` at line 26, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `result`

A constant in `web/scripts/run-tests.mjs` at line 7, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

## Examples

No test in the map calls a definition of its core files.
