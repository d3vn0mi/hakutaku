<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/app/`

`web/app/` holds 3 production files and 0 test files, 99 lines in all. 1 of its files is in the core set, and 2 are entry points.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-app-49116f61.md` against the source hash `f6051e7246f10d20bb1c0f94ee065c3db7350ed292deea2dcd245b1e1d9b455c`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/app/"]
  n1["web/src/sky/"]
  n2["web/src/format/"]
  n3["web/src/time/"]
  n4["web/src/plugins/"]
  n0 -->|"8"| n1
  n0 -->|"2"| n2
  n0 -->|"1"| n4
  n0 -->|"1"| n3
```

Every one of its 4 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [web\/src\/sky\/](../web-src-sky/README.md) | 8 |
| [web\/src\/format\/](../web-src-format/README.md) | 2 |
| [web\/src\/plugins\/](../web-src-plugins/README.md) | 1 |
| [web\/src\/time\/](../web-src-time/README.md) | 1 |

No other component's production files import its files.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/app/api/stars/route.ts` | 19 | 64 | 0 | yes |
| `web/app/layout.tsx` | 14 | 65 | 0 | no |
| `web/app/page.tsx` | 66 | 66 | 0 | no |

It holds no test file.

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `web/app/api/stars/route.ts` | `route` | `web/app/api/stars/route.ts` line 1 |
| `web/app/page.tsx` | `route` | `web/app/page.tsx` line 1 |

## Definitions

The 8 most used of its 9 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `DEFAULT_LIMIT`

A constant in `web/app/api/stars/route.ts` at line 4, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `GET`

A function in `web/app/api/stars/route.ts` at line 8, used by 0 other production files.

- The map holds no bound or scoped call to it.
- Calls 4 definitions at 4 sites: `Catalog.constructor` in `web/src/sky/catalog.ts` (bound), `Catalog.brightest` in `web/src/sky/catalog.ts` (bound), `formatRightAscension` in `web/src/format/angles.ts` (bound), and 1 more.

### `metadata`

A constant in `web/app/layout.tsx` at line 3, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `RootLayout`

A function in `web/app/layout.tsx` at line 8, used by 0 other production files.

- The map holds no bound or scoped call to it.
- It calls no definition the map binds.

### `PLUGINS`

A constant in `web/app/page.tsx` at line 15, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `OBSERVER`

A constant in `web/app/page.tsx` at line 16, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `SATURN_ORBIT_AU`

A constant in `web/app/page.tsx` at line 17, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `PAGE`

A constant in `web/app/page.tsx` at line 18, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

## Examples

No test in the map calls a definition of its core files.
