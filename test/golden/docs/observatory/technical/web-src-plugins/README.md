<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `web/src/plugins/`

`web/src/plugins/` holds 2 production files and 2 test files, 112 lines in all. 1 of its files is in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-web-src-plugins-2558b378.md` against the source hash `1f726301cd59a698b044a94ab041538aa707a13b0d58ac64ae98f203a21e9675`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/plugins/"]
  n1["web/app/"]
  n1 -->|"1"| n0
```

Every one of its 1 neighbour is drawn.

Its production files import no other component's files.

| Imported by | Imports |
| --- | --- |
| [web\/app\/](../web-app/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `web/src/plugins/registry.ts` | 41 | 17 | 2 | yes |
| `web/src/plugins/loader.ts` | 37 | 47 | 2 | no |

Test files:

| File | Lines |
| --- | --- |
| `web/src/plugins/loader.test.ts` | 13 |
| `web/src/plugins/registry.test.ts` | 21 |

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 11 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `loadPlugins`

A function in `web/src/plugins/loader.ts` at line 23, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `Page` in `web/app/page.tsx` (bound), the top level of `web/src/plugins/loader.test.ts` (bound).
- Calls 2 definitions at 2 sites: `PluginRegistry.constructor` in `web/src/plugins/registry.ts` (bound), `loadPlugin` in `web/src/plugins/loader.ts` (bound).

### `PluginModule`

A type in `web/src/plugins/registry.ts` at line 8, used by 1 other production file.

- A type is used, not called: `code_references` lists its uses.

### `PluginRegistry`

A class in `web/src/plugins/registry.ts` at line 12, used by 1 other production file.

- The map holds no bound or scoped call to it.
- It calls no definition the map binds.

### `PluginRegistry.constructor`

A method in `web/src/plugins/registry.ts` at line 16, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `loadPlugins` in `web/src/plugins/loader.ts` (bound), the top level of `web/src/plugins/registry.test.ts` (bound).
- It calls no definition the map binds.

### `PluginRegistry.host`

A method in `web/src/plugins/registry.ts` at line 19, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 2 bound, 0 scoped. The strongest: `loadPlugin` in `web/src/plugins/loader.ts` (bound), the top level of `web/src/plugins/registry.test.ts` (bound).
- It calls no definition the map binds.

### `PluginRegistry.add`

A method in `web/src/plugins/registry.ts` at line 28, used by 1 other production file.

- Called at 3 sites from 2 definitions in 2 files: 3 bound, 0 scoped. The strongest: `loadPlugin` in `web/src/plugins/loader.ts` (bound), the top level of `web/src/plugins/registry.test.ts` (bound).
- It calls no definition the map binds.

### `PluginManifest`

A type in `web/src/plugins/loader.ts` at line 3, used by 0 other production files.

- A type is used, not called: `code_references` lists its uses.

### `loadPlugin`

A function in `web/src/plugins/loader.ts` at line 10, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 1 bound, 0 scoped. The strongest: `loadPlugins` in `web/src/plugins/loader.ts` (bound).
- Calls 2 definitions at 2 sites: `PluginRegistry.host` in `web/src/plugins/registry.ts` (bound), `PluginRegistry.add` in `web/src/plugins/registry.ts` (bound).

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `PluginRegistry.constructor`, called in `web/src/plugins/registry.test.ts` at line 6

```typescript
describe("PluginRegistry", () => {
  it("keeps the layers a plugin adds through its host", () => {
    const registry = new PluginRegistry(60);
    const host = registry.host();
    host.addLayer("glow", (t) => t / 10);
    expect(host.latitude()).toBe(60);
    expect(registry.layerNames()).toEqual(["glow"]);
```

### `PluginRegistry.host`, called in `web/src/plugins/registry.test.ts` at line 7

```typescript
  it("keeps the layers a plugin adds through its host", () => {
    const registry = new PluginRegistry(60);
    const host = registry.host();
    host.addLayer("glow", (t) => t / 10);
    expect(host.latitude()).toBe(60);
    expect(registry.layerNames()).toEqual(["glow"]);
    expect(registry.strength("glow", 5)).toBe(0.5);
```

### `PluginRegistry.add`, called in `web/src/plugins/registry.test.ts` at line 18

```typescript
    const registry = new PluginRegistry();
    const module = { activate: () => "twice" };
    registry.add("twice", module);
    expect(() => registry.add("twice", module)).toThrow("already loaded");
  });
});
```
