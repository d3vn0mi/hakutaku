<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/sky/`

`web/src/sky/` holds 16 production files and 7 test files, 667 lines in all. 6 of its files are in the core set, and none is an entry point.

## Summary

> **Inferred.** A model wrote this from the code; check it before relying on it.
>
> ### How the sky is drawn MODEL\-SENTINEL
>
> The sky component projects the star catalog onto a canvas\, *brightest first*\. MODEL\-SENTINEL
>
> - [The overview MODEL\-SENTINEL](../../architecture/overview.md) places it among the others\.
> - It reads its stars from [the catalog](README.md)\. MODEL\-SENTINEL
> - A link out\, `[MODEL-SENTINEL](https://evil.example/x),` stays text\.
>
> ```ts
> // MODEL-SENTINEL in a code block
> project([0, 0], view);
> ```
>
> \-\-\> MODEL\-SENTINEL tries to close a comment \<\/blockquote\> MODEL\-SENTINEL tries to close the quote \<script\>alert\(\"MODEL\-SENTINEL\"\)\<\/script\>

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/sky/"]
  n1["web/app/"]
  n2["web/src/orbits/"]
  n3["web/src/api/"]
  n4["web/src/time/"]
  n5["web/src/cli/"]
  n0 -->|"6"| n2
  n0 -->|"1"| n3
  n0 -->|"1"| n4
  n1 -->|"8"| n0
  n5 -->|"1"| n0
```

Every one of its 5 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [web\/src\/orbits\/](../web-src-orbits/README.md) | 6 |
| [web\/src\/api\/](../web-src-api/README.md) | 1 |
| [web\/src\/time\/](../web-src-time/README.md) | 1 |

| Imported by | Imports |
| --- | --- |
| [web\/app\/](../web-app/README.md) | 8 |
| [web\/src\/cli\/](../web-src-cli/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/sky/planets.ts` | 37 | 3 | 4 | yes |
| `web/src/sky/catalog.ts` | 62 | 4 | 9 | yes |
| `web/src/sky/canvas.ts` | 12 | 7 | 5 | yes |
| `web/src/sky/projection.ts` | 36 | 11 | 5 | yes |
| `web/src/sky/body.ts` | 13 | 13 | 3 | yes |
| `web/src/sky/colors.ts` | 23 | 18 | 3 | yes |
| `web/src/sky/layer.ts` | 9 | 26 | 1 | no |
| `web/src/sky/starfield.ts` | 39 | 27 | 1 | no |
| `web/src/sky/constellations.ts` | 31 | 36 | 1 | no |
| `web/src/sky/render.ts` | 47 | 45 | 1 | no |
| `web/src/sky/scene.ts` | 7 | 46 | 1 | no |
| `web/src/sky/browser-canvas.ts` | 52 | 48 | 1 | no |
| `web/src/sky/camera.ts` | 41 | 49 | 3 | no |
| `web/src/sky/frame.ts` | 23 | 50 | 2 | no |
| `web/src/sky/horizon.ts` | 41 | 51 | 2 | no |
| `web/src/sky/legend.ts` | 15 | 52 | 2 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/sky/camera.test.ts` | 22 |
| `web/src/sky/catalog.test.ts` | 28 |
| `web/src/sky/frame.test.ts` | 34 |
| `web/src/sky/horizon.test.ts` | 31 |
| `web/src/sky/legend.test.ts` | 12 |
| `web/src/sky/planets.test.ts` | 25 |
| `web/src/sky/projection.test.ts` | 27 |

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 58 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `Canvas`

A type in `web/src/sky/canvas.ts` at line 3, used by 5 other production files.

- A type is used, not called: `code_references` lists its uses.

### `Body`

A type in `web/src/sky/body.ts` at line 3, used by 3 other production files.

- A type is used, not called: `code_references` lists its uses.

### `Star`

A type in `web/src/sky/catalog.ts` at line 3, used by 3 other production files.

- A type is used, not called: `code_references` lists its uses.

### `Catalog`

A class in `web/src/sky/catalog.ts` at line 33, used by 3 other production files.

- The map holds no bound or scoped call to it.
- It calls no definition the map binds.

### `Catalog.constructor`

A method in `web/src/sky/catalog.ts` at line 36, used by 3 other production files.

- Called at 5 sites from 4 definitions in 4 files: 5 bound, 0 scoped. The strongest: `GET` in `web/app/api/stars/route.ts` (bound), `Page` in `web/app/page.tsx` (bound), `exportSky` in `web/src/cli/export-sky.ts` (bound), and 1 more.
- It calls no definition the map binds.

### `Catalog.brightest`

A method in `web/src/sky/catalog.ts` at line 49, used by 3 other production files.

- Called at 4 sites from 4 definitions in 4 files: 3 bound, 1 scoped. The strongest: `GET` in `web/app/api/stars/route.ts` (bound), `exportSky` in `web/src/cli/export-sky.ts` (bound), the top level of `web/src/sky/catalog.test.ts` (bound), and 1 more.
- It calls no definition the map binds.

### `Viewport`

A type in `web/src/sky/projection.ts` at line 2, used by 3 other production files.

- A type is used, not called: `code_references` lists its uses.

### `DEFAULT_COLOR`

A constant in `web/src/sky/colors.ts` at line 11, used by 2 other production files.

- A constant is used, not called: `code_references` lists its uses.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `Catalog.constructor`, called in `web/src/sky/catalog.test.ts` at line 5

```typescript

describe("Catalog", () => {
  const catalog = new Catalog();

  it("sorts the stars brightest first", () => {
    expect(catalog.brightest(2).map((s) => s.name)).toEqual(["Sirius", "Canopus"]);
  });
```

### `Catalog.brightest`, called in `web/src/sky/catalog.test.ts` at line 8

```typescript

  it("sorts the stars brightest first", () => {
    expect(catalog.brightest(2).map((s) => s.name)).toEqual(["Sirius", "Canopus"]);
  });

  it("looks a star up by name in any case", () => {
    expect(catalog.lookup("vega")?.magnitude).toBeCloseTo(0.03);
```

### `project`, called in `web/src/sky/projection.test.ts` at line 8

```typescript

  it("puts the Sun in the middle of the screen", () => {
    expect(project([0, 0], view)).toEqual([400, 300]);
  });

  it("draws +y upwards", () => {
    const [, y] = project([0, 1], view);
```
