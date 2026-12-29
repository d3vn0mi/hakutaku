<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/`

`web/` holds 2 production files and 0 test files, 22 lines in all. 1 of its files is in the core set, and none is an entry point.

## Neighbourhood

No production file of another component imports its files, or is imported by them.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/next.config.mjs` | 9 | 67 | 0 | yes |
| `web/vitest.config.ts` | 13 | 71 | 0 | no |

It holds no test file.

## Entry points

None of its files is an entry point.

## Definitions

Its 1 definition, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `nextConfig`

A constant in `web/next.config.mjs` at line 2, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

## Examples

No test in the map calls a definition of its core files.
