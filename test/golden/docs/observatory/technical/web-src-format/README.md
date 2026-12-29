<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/format/`

`web/src/format/` holds 2 production files and 2 test files, 101 lines in all. 1 of its files is in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-src-format-5c615ae0.md` against the source hash `c3b6456fd2a4d983de22b19e8420d4b6be4bdfea0fa2515a10baaffac04edf11`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/format/"]
  n1["web/src/cli/"]
  n2["web/app/"]
  n2 -->|"2"| n0
  n1 -->|"2"| n0
```

Every one of its 2 neighbours is drawn.

Its production files import no other component's files.

| Imported by | Imports |
| --- | --- |
| [web\/app\/](../web-app/README.md) | 2 |
| [web\/src\/cli\/](../web-src-cli/README.md) | 2 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/format/angles.ts` | 37 | 24 | 4 | yes |
| `web/src/format/table.ts` | 23 | 41 | 2 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/format/angles.test.ts` | 23 |
| `web/src/format/table.test.ts` | 18 |

## Entry points

None of its files is an entry point.

## Definitions

Its 7 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `formatRightAscension`

A function in `web/src/format/angles.ts` at line 22, used by 2 other production files.

- Called at 4 sites from 3 definitions in 3 files: 4 bound, 0 scoped. The strongest: `GET` in `web/app/api/stars/route.ts` (bound), `exportSky` in `web/src/cli/export-sky.ts` (bound), the top level of `web/src/format/angles.test.ts` (bound).
- Calls 2 definitions at 4 sites: `sexagesimal` in `web/src/format/angles.ts` (bound), `pad` in `web/src/format/angles.ts` (bound).

### `formatDeclination`

A function in `web/src/format/angles.ts` at line 29, used by 2 other production files.

- Called at 5 sites from 3 definitions in 3 files: 5 bound, 0 scoped. The strongest: `GET` in `web/app/api/stars/route.ts` (bound), `exportSky` in `web/src/cli/export-sky.ts` (bound), the top level of `web/src/format/angles.test.ts` (bound).
- Calls 2 definitions at 4 sites: `sexagesimal` in `web/src/format/angles.ts` (bound), `pad` in `web/src/format/angles.ts` (bound).

### `formatMagnitude`

A function in `web/src/format/angles.ts` at line 35, used by 2 other production files.

- Called at 4 sites from 3 definitions in 3 files: 4 bound, 0 scoped. The strongest: `Page` in `web/app/page.tsx` (bound), `exportSky` in `web/src/cli/export-sky.ts` (bound), the top level of `web/src/format/angles.test.ts` (bound).
- It calls no definition the map binds.

### `formatTable`

A function in `web/src/format/table.ts` at line 6, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `exportSky` in `web/src/cli/export-sky.ts` (bound), the top level of `web/src/format/table.test.ts` (bound).
- It calls no definition the map binds.

### `pad`

A function in `web/src/format/angles.ts` at line 3, used by 0 other production files.

- Called at 6 sites from 2 definitions in 1 file: 6 bound, 0 scoped. The strongest: `formatRightAscension` in `web/src/format/angles.ts` (bound), `formatDeclination` in `web/src/format/angles.ts` (bound).
- It calls no definition the map binds.

### `sexagesimal`

A function in `web/src/format/angles.ts` at line 6, used by 0 other production files.

- Called at 2 sites from 2 definitions in 1 file: 2 bound, 0 scoped. The strongest: `formatRightAscension` in `web/src/format/angles.ts` (bound), `formatDeclination` in `web/src/format/angles.ts` (bound).
- It calls no definition the map binds.

### `NUMERIC`

A constant in `web/src/format/table.ts` at line 4, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `formatRightAscension`, called in `web/src/format/angles.test.ts` at line 6

```typescript
describe("angles", () => {
  it("writes right ascension in hours", () => {
    expect(formatRightAscension(101.287)).toBe("06h 45m 09s");
    expect(formatRightAscension(0)).toBe("00h 00m 00s");
  });

  it("writes declination with its sign", () => {
```

### `formatDeclination`, called in `web/src/format/angles.test.ts` at line 11

```typescript

  it("writes declination with its sign", () => {
    expect(formatDeclination(-16.716)).toBe("-16d 42m 58s");
    expect(formatDeclination(38.784)).toBe("+38d 47m 02s");
  });

  it("carries a rounded 60 seconds into the minutes", () => {
```

### `formatMagnitude`, called in `web/src/format/angles.test.ts` at line 20

```typescript

  it("writes magnitudes with a sign and two decimals", () => {
    expect(formatMagnitude(-1.46)).toBe("-1.46 mag");
    expect(formatMagnitude(0.03)).toBe("+0.03 mag");
  });
});
```
