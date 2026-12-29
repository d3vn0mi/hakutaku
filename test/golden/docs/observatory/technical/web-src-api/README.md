<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/api/`

`web/src/api/` holds 5 production files and 4 test files, 257 lines in all. 1 of its files is in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-src-api-e97073c7.md` against the source hash `8259c64467632a959c601a57166f91f43ecd6dffd57369348a816110d63fe854`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/api/"]
  n1["web/src/orbits/"]
  n2["web/src/sky/"]
  n3["web/src/time/"]
  n0 -->|"2"| n1
  n0 -->|"1"| n3
  n2 -->|"1"| n0
```

Every one of its 3 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [web\/src\/orbits\/](../web-src-orbits/README.md) | 2 |
| [web\/src\/time\/](../web-src-time/README.md) | 1 |

| Imported by | Imports |
| --- | --- |
| [web\/src\/sky\/](../web-src-sky/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/api/types.ts` | 17 | 12 | 2 | yes |
| `web/src/api/ephemeris-client.ts` | 66 | 28 | 2 | no |
| `web/src/api/cache.ts` | 29 | 42 | 2 | no |
| `web/src/api/retry.ts` | 23 | 43 | 2 | no |
| `web/src/api/schema.ts` | 29 | 44 | 2 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/api/cache.test.ts` | 21 |
| `web/src/api/ephemeris-client.test.ts` | 21 |
| `web/src/api/retry.test.ts` | 29 |
| `web/src/api/schema.test.ts` | 22 |

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 19 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `ElementsRecord`

A type in `web/src/api/types.ts` at line 4, used by 2 other production files.

- A type is used, not called: `code_references` lists its uses.

### `TtlCache`

A class in `web/src/api/cache.ts` at line 4, used by 1 other production file.

- The map holds no bound or scoped call to it.
- It calls no definition the map binds.

### `TtlCache.constructor`

A method in `web/src/api/cache.ts` at line 7, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `EphemerisClient` in `web/src/api/ephemeris-client.ts` (bound), the top level of `web/src/api/cache.test.ts` (bound).
- It calls no definition the map binds.

### `TtlCache.get`

A method in `web/src/api/cache.ts` at line 12, used by 1 other production file.

- Called at 4 sites from 2 definitions in 2 files: 4 bound, 0 scoped. The strongest: `EphemerisClient.orbits` in `web/src/api/ephemeris-client.ts` (bound), the top level of `web/src/api/cache.test.ts` (bound).
- Calls 1 definition at 1 site: `ReplayClock.now` in `web/src/time/clock.ts` (scoped).

### `TtlCache.set`

A method in `web/src/api/cache.ts` at line 22, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `EphemerisClient.orbits` in `web/src/api/ephemeris-client.ts` (bound), the top level of `web/src/api/cache.test.ts` (bound).
- Calls 1 definition at 1 site: `ReplayClock.now` in `web/src/time/clock.ts` (scoped).

### `describeSource`

A function in `web/src/api/ephemeris-client.ts` at line 17, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `legendFor` in `web/src/sky/legend.ts` (bound), the top level of `web/src/api/ephemeris-client.test.ts` (bound).
- It calls no definition the map binds.

### `withRetry`

A function in `web/src/api/retry.ts` at line 7, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `EphemerisClient.orbits` in `web/src/api/ephemeris-client.ts` (bound), the top level of `web/src/api/retry.test.ts` (bound).
- It calls no definition the map binds.

### `parseRecords`

A function in `web/src/api/schema.ts` at line 22, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `EphemerisClient.orbits` in `web/src/api/ephemeris-client.ts` (bound), the top level of `web/src/api/schema.test.ts` (bound).
- Calls 1 definition at 1 site: `recordProblems` in `web/src/api/schema.ts` (bound).

## Examples

No test in the map calls a definition of its core files.
