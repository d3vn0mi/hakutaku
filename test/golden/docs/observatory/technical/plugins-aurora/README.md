<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `plugins/aurora/`

`plugins/aurora/` holds 2 production files and 1 test file, 63 lines in all. 1 of its files is in the core set, and 1 is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-plugins-aurora-bb79dfae.md` against the source hash `478f757a6360361a7bebe6773aad771ccdb043b4371752e868a21fc181cc9908`.*

## Neighbourhood

No production file of another component imports its files, or is imported by them.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `plugins/aurora/forecast.ts` | 28 | 21 | 2 | yes |
| `plugins/aurora/index.ts` | 15 | 53 | 0 | no |

Test files:

| File | Lines |
| --- | --- |
| `plugins/aurora/forecast.test.ts` | 20 |

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `plugins/aurora/index.ts` | `plugin` | `plugins/aurora/plugin.json` line 4 |

## Definitions

Its 7 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `kpAt`

A function in `plugins/aurora/forecast.ts` at line 10, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `activate` in `plugins/aurora/index.ts` (bound), the top level of `plugins/aurora/forecast.test.ts` (bound).
- It calls no definition the map binds.

### `auroraChance`

A function in `plugins/aurora/forecast.ts` at line 23, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `activate` in `plugins/aurora/index.ts` (bound), the top level of `plugins/aurora/forecast.test.ts` (bound).
- Calls 1 definition at 1 site: `visibleDownTo` in `plugins/aurora/forecast.ts` (bound).

### `ROTATION_DAYS`

A constant in `plugins/aurora/forecast.ts` at line 5, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `QUIET_KP`

A constant in `plugins/aurora/forecast.ts` at line 6, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `visibleDownTo`

A function in `plugins/aurora/forecast.ts` at line 17, used by 0 other production files.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `auroraChance` in `plugins/aurora/forecast.ts` (bound), the top level of `plugins/aurora/forecast.test.ts` (bound).
- It calls no definition the map binds.

### `AuroraHost`

A type in `plugins/aurora/index.ts` at line 4, used by 0 other production files.

- A type is used, not called: `code_references` lists its uses.

### `activate`

A function in `plugins/aurora/index.ts` at line 12, used by 0 other production files.

- The map holds no bound or scoped call to it.
- Calls 2 definitions at 2 sites: `auroraChance` in `plugins/aurora/forecast.ts` (bound), `kpAt` in `plugins/aurora/forecast.ts` (bound).

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `kpAt`, called in `plugins/aurora/forecast.test.ts` at line 7

```typescript
  it("keeps Kp between quiet and 9", () => {
    for (let t = 0; t < 60; t += 0.5) {
      expect(kpAt(t)).toBeGreaterThanOrEqual(2);
      expect(kpAt(t)).toBeLessThanOrEqual(9);
    }
  });
```

### `auroraChance`, called in `plugins/aurora/forecast.test.ts` at line 17

```typescript

  it("gives a high chance far north and none near the equator", () => {
    expect(auroraChance(5, 70)).toBeCloseTo(0.9);
    expect(auroraChance(5, 10)).toBe(0);
  });
});
```

### `visibleDownTo`, called in `plugins/aurora/forecast.test.ts` at line 13

```typescript

  it("brings the aurora further south as Kp rises", () => {
    expect(visibleDownTo(8)).toBeLessThan(visibleDownTo(2));
  });

  it("gives a high chance far north and none near the equator", () => {
    expect(auroraChance(5, 70)).toBeCloseTo(0.9);
```
