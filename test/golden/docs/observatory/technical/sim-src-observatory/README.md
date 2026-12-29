<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `sim/src/observatory/`

`sim/src/observatory/` holds 3 production files and 0 test files, 34 lines in all. 1 of its files is in the core set, and 1 is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-sim-src-observatory-24c8eb89.md` against the source hash `40d133fe81466c85d497de6d95ca63c3f8a815b3b4c52bbcf380aaa8386e3680`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["sim/src/observatory/"]
  n1["sim/src/observatory/ephemeris/"]
  n0 -->|"1"| n1
  n1 -->|"1"| n0
```

Every one of its 1 neighbour is drawn.

| It imports from | Imports |
| --- | --- |
| [sim\/src\/observatory\/ephemeris\/](../sim-src-observatory-ephemeris/README.md) | 1 |

| Imported by | Imports |
| --- | --- |
| [sim\/src\/observatory\/ephemeris\/](../sim-src-observatory-ephemeris/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `sim/src/observatory/config.py` | 26 | 32 | 1 | yes |
| `sim/src/observatory/__init__.py` | 3 | 56 | 0 | no |
| `sim/src/observatory/__main__.py` | 5 | 57 | 0 | no |

It holds no test file.

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `sim/src/observatory/__main__.py` | `main-guard` | `sim/src/observatory/__main__.py` line 1 |
| `sim/src/observatory/__main__.py` | `procfile` | `Procfile` line 2 |

## Definitions

Its 5 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `load_settings`

A function in `sim/src/observatory/config.py` at line 19, used by 1 other production file.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: `main` in `sim/src/observatory/ephemeris/cli.py` (scoped).
- Calls 1 definition at 1 site: `Settings` in `sim/src/observatory/config.py` (scoped).

### `DEFAULT_PORT`

A constant in `sim/src/observatory/config.py` at line 7, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `DEFAULT_CACHE_DIR`

A constant in `sim/src/observatory/config.py` at line 8, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `DEFAULT_UPSTREAM_URL`

A constant in `sim/src/observatory/config.py` at line 9, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `Settings`

A class in `sim/src/observatory/config.py` at line 12, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: `load_settings` in `sim/src/observatory/config.py` (scoped).
- It calls no definition the map binds.

## Examples

No test in the map calls a definition of its core files.
