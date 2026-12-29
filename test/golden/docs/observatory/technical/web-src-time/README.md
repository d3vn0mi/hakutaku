<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/time/`

`web/src/time/` holds 2 production files and 2 test files, 88 lines in all. 1 of its files is in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-src-time-6a80da13.md` against the source hash `3c0f2bb30ec67880fcc8833b4f33da3df792488f670abcf57c51510f57c5343b`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/time/"]
  n1["web/src/orbits/"]
  n2["web/src/sky/"]
  n3["web/src/api/"]
  n4["web/app/"]
  n0 -->|"1"| n1
  n4 -->|"1"| n0
  n3 -->|"1"| n0
  n2 -->|"1"| n0
```

Every one of its 4 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [web\/src\/orbits\/](../web-src-orbits/README.md) | 1 |

| Imported by | Imports |
| --- | --- |
| [web\/app\/](../web-app/README.md) | 1 |
| [web\/src\/api\/](../web-src-api/README.md) | 1 |
| [web\/src\/sky\/](../web-src-sky/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/time/clock.ts` | 24 | 16 | 3 | yes |
| `web/src/time/julian.ts` | 26 | 30 | 3 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/time/clock.test.ts` | 18 |
| `web/src/time/julian.test.ts` | 20 |

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 11 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `Clock`

A type in `web/src/time/clock.ts` at line 2, used by 1 other production file.

- A type is used, not called: `code_references` lists its uses.

### `systemClock`

A constant in `web/src/time/clock.ts` at line 6, used by 1 other production file.

- A constant is used, not called: `code_references` lists its uses.

### `ReplayClock.now`

A method in `web/src/time/clock.ts` at line 20, used by 1 other production file.

- Called at 5 sites from 4 definitions in 3 files: 2 bound, 3 scoped. The strongest: the top level of `web/src/time/clock.test.ts` (bound), `ReplayClock.constructor` in `web/src/time/clock.ts` (scoped), `TtlCache.get` in `web/src/api/cache.ts` (scoped), and 1 more.
- Calls 1 definition at 1 site: `ReplayClock.now` in `web/src/time/clock.ts` (scoped).

### `julianDay`

A function in `web/src/time/julian.ts` at line 8, used by 1 other production file.

- Called at 4 sites from 3 definitions in 3 files: 4 bound, 0 scoped. The strongest: `daysSinceJ2000` in `web/src/time/julian.ts` (bound), `Page` in `web/app/page.tsx` (bound), the top level of `web/src/time/julian.test.ts` (bound).
- It calls no definition the map binds.

### `daysSinceJ2000`

A function in `web/src/time/julian.ts` at line 18, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `Page` in `web/app/page.tsx` (bound), the top level of `web/src/time/julian.test.ts` (bound).
- Calls 1 definition at 1 site: `julianDay` in `web/src/time/julian.ts` (bound).

### `siderealDegrees`

A function in `web/src/time/julian.ts` at line 23, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `altitudeOf` in `web/src/sky/horizon.ts` (bound), the top level of `web/src/time/julian.test.ts` (bound).
- It calls no definition the map binds.

### `ReplayClock`

A class in `web/src/time/clock.ts` at line 9, used by 0 other production files.

- The map holds no bound or scoped call to it.
- It calls no definition the map binds.

### `ReplayClock.constructor`

A method in `web/src/time/clock.ts` at line 12, used by 0 other production files.

- Called at 2 sites from 1 definition in 1 file: 2 bound, 0 scoped. The strongest: the top level of `web/src/time/clock.test.ts` (bound).
- Calls 1 definition at 1 site: `ReplayClock.now` in `web/src/time/clock.ts` (scoped).

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `ReplayClock.now`, called in `web/src/time/clock.test.ts` at line 9

```typescript
    const start = new Date("2026-08-12T22:00:00Z");
    const replay = new ReplayClock(start, 60, new FakeClock());
    expect(replay.now().toISOString()).toBe(start.toISOString());
  });

  it("runs faster than the clock beneath it", () => {
    const beneath = new FakeClock();
```

### `ReplayClock.constructor`, called in `web/src/time/clock.test.ts` at line 8

```typescript
  it("starts at its start time", () => {
    const start = new Date("2026-08-12T22:00:00Z");
    const replay = new ReplayClock(start, 60, new FakeClock());
    expect(replay.now().toISOString()).toBe(start.toISOString());
  });

  it("runs faster than the clock beneath it", () => {
```
