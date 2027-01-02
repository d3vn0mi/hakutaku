<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/orbits/`

`web/src/orbits/` holds 5 production files and 4 test files, 222 lines in all. 3 of its files are in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-src-orbits-55649ccc.md` against the source hash `693012210d4dc8705afcf10012f294f4f8d2c9d1a389e227eac7ecd2f3b602c0`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/orbits/"]
  n1["web/src/sky/"]
  n2["web/src/api/"]
  n3["web/src/time/"]
  n1 -->|"6"| n0
  n2 -->|"2"| n0
  n3 -->|"1"| n0
```

Every one of its 3 neighbours is drawn.

Its production files import no other component's files.

| Imported by | Imports |
| --- | --- |
| [web\/src\/sky\/](../web-src-sky/README.md) | 6 |
| [web\/src\/api\/](../web-src-api/README.md) | 2 |
| [web\/src\/time\/](../web-src-time/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/orbits/constants.ts` | 15 | 1 | 5 | yes |
| `web/src/orbits/units.ts` | 29 | 5 | 5 | yes |
| `web/src/orbits/kepler.ts` | 41 | 8 | 5 | yes |
| `web/src/orbits/elements.ts` | 23 | 23 | 2 | no |
| `web/src/orbits/precession.ts` | 16 | 31 | 2 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/orbits/elements.test.ts` | 13 |
| `web/src/orbits/kepler.test.ts` | 41 |
| `web/src/orbits/precession.test.ts` | 15 |
| `web/src/orbits/units.test.ts` | 29 |

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 23 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `Orbit`

A class in `web/src/orbits/kepler.ts` at line 26, used by 4 other production files.

- Called at 5 sites from 4 definitions in 3 files: 5 bound, 0 scoped. The strongest: `PLANETS` in `web/src/sky/planets.ts` (bound), `toOrbit` in `web/src/api/ephemeris-client.ts` (bound), the top level of `web/src/orbits/kepler.test.ts` (bound), and 1 more.
- It calls no definition the map binds.

### `toRadians`

A function in `web/src/orbits/units.ts` at line 4, used by 3 other production files.

- Called at 4 sites from 4 definitions in 4 files: 4 bound, 0 scoped. The strongest: `PLANETS` in `web/src/sky/planets.ts` (bound), `toOrbit` in `web/src/api/ephemeris-client.ts` (bound), `precessLongitude` in `web/src/orbits/precession.ts` (bound), and 1 more.
- It calls no definition the map binds.

### `J2000`

A constant in `web/src/orbits/constants.ts` at line 7, used by 2 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `TWO_PI`

A constant in `web/src/orbits/constants.ts` at line 9, used by 2 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `normalizeAngle`

A function in `web/src/orbits/units.ts` at line 14, used by 2 other production files.

- Called at 4 sites from 3 definitions in 3 files: 4 bound, 0 scoped. The strongest: `solveKepler` in `web/src/orbits/kepler.ts` (bound), `precessLongitude` in `web/src/orbits/precession.ts` (bound), the top level of `web/src/orbits/units.test.ts` (bound).
- It calls no definition the map binds.

### `AU_KM`

A constant in `web/src/orbits/constants.ts` at line 4, used by 1 other production file.

- A constant is used, not called: `code_references` lists its uses.

### `DAY_SECONDS`

A constant in `web/src/orbits/constants.ts` at line 5, used by 1 other production file.

- A constant is used, not called: `code_references` lists its uses.

### `JULIAN_CENTURY_DAYS`

A constant in `web/src/orbits/constants.ts` at line 8, used by 1 other production file.

- A constant is used, not called: `code_references` lists its uses.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `Orbit`, called in `web/src/orbits/kepler.test.ts` at line 29

```typescript
  });

  it.each([[new Orbit()], [Object.assign(new Orbit(), { name: "copy" })]])(
    "is at aphelion after half a period (%#)",
    (o) => {
      expect(o.position(HALF)[0]).toBeCloseTo(-1);
    },
```

### `toRadians`, called in `web/src/orbits/units.test.ts` at line 13

```typescript
describe("units", () => {
  it("converts degrees and radians both ways", () => {
    expect(toRadians(180)).toBeCloseTo(Math.PI);
    expect(toDegrees(Math.PI / 2)).toBeCloseTo(90);
  });

  it("brings an angle into one turn", () => {
```

### `normalizeAngle`, called in `web/src/orbits/units.test.ts` at line 18

```typescript

  it("brings an angle into one turn", () => {
    expect(normalizeAngle(-Math.PI / 2)).toBeCloseTo((3 * Math.PI) / 2);
    expect(normalizeAngle(5 * Math.PI)).toBeCloseTo(Math.PI);
  });

  it("converts astronomical units and kilometres", () => {
```
