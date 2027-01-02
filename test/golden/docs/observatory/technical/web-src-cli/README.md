<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/cli/`

`web/src/cli/` holds 2 production files and 2 test files, 86 lines in all. 1 of its files is in the core set, and 1 is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-src-cli-f069cf7e.md` against the source hash `662999d8ed5d8ecd7b2ebb1e49cdd20e38171652620d76d9be8de27552a110c9`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/cli/"]
  n1["web/src/format/"]
  n2["web/src/sky/"]
  n0 -->|"2"| n1
  n0 -->|"1"| n2
```

Every one of its 2 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [web\/src\/format\/](../web-src-format/README.md) | 2 |
| [web\/src\/sky\/](../web-src-sky/README.md) | 1 |

No other component's production files import its files.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/cli/csv.ts` | 15 | 40 | 2 | yes |
| `web/src/cli/export-sky.ts` | 44 | 70 | 1 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/cli/csv.test.ts` | 8 |
| `web/src/cli/export-sky.test.ts` | 19 |

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `web/src/cli/export-sky.ts` | `bin` | `web/package.json` line 7 |

## Definitions

Its 5 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `toCsv`

A function in `web/src/cli/csv.ts` at line 10, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `exportSky` in `web/src/cli/export-sky.ts` (bound), the top level of `web/src/cli/csv.test.ts` (bound).
- It calls no definition the map binds.

### `NEEDS_QUOTES`

A constant in `web/src/cli/csv.ts` at line 4, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `quote`

A function in `web/src/cli/csv.ts` at line 6, used by 0 other production files.

- The map holds no bound or scoped call to it.
- It calls no definition the map binds.

### `USAGE`

A constant in `web/src/cli/export-sky.ts` at line 6, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `exportSky`

A function in `web/src/cli/export-sky.ts` at line 10, used by 0 other production files.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: the top level of `web/src/cli/export-sky.ts` (bound), the top level of `web/src/cli/export-sky.test.ts` (bound).
- Calls 7 definitions at 7 sites: `Catalog.constructor` in `web/src/sky/catalog.ts` (bound), `Catalog.brightest` in `web/src/sky/catalog.ts` (bound), `formatRightAscension` in `web/src/format/angles.ts` (bound), and 4 more.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `toCsv`, called in `web/src/cli/csv.test.ts` at line 5

```typescript

it("quotes only the cells that need it", () => {
  expect(toCsv(["name", "note"], [["Vega", 'the "summer" star, bright']])).toBe(
    'name,note\nVega,"the ""summer"" star, bright"',
  );
});
```
