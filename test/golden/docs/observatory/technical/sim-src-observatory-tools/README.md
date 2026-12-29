<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `sim/src/observatory/tools/`

`sim/src/observatory/tools/` holds 3 production files and 0 test files, 60 lines in all. 1 of its files is in the core set, and 1 is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-sim-src-observatory-tools-d0553989.md` against the source hash `b2c9690f581f466ce21955fcbe4747271d3594c9f6c62ecb3a89a4846f75e988`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["sim/src/observatory/tools/"]
  n1["sim/src/observatory/ephemeris/"]
  n2["sim/src/observatory/catalog/"]
  n0 -->|"2"| n1
  n0 -->|"1"| n2
```

Every one of its 2 neighbours is drawn.

| It imports from | Imports |
| --- | --- |
| [sim\/src\/observatory\/ephemeris\/](../sim-src-observatory-ephemeris/README.md) | 2 |
| [sim\/src\/observatory\/catalog\/](../sim-src-observatory-catalog/README.md) | 1 |

No other component's production files import its files.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `sim/src/observatory/tools/__init__.py` | 1 | 61 | 0 | yes |
| `sim/src/observatory/tools/export.py` | 16 | 62 | 0 | no |
| `sim/src/observatory/tools/rebuild.py` | 43 | 63 | 0 | no |

It holds no test file.

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `sim/src/observatory/tools/rebuild.py` | `main-guard` | `sim/src/observatory/tools/rebuild.py` line 42 |

## Definitions

Its 3 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `export_csv`

A function in `sim/src/observatory/tools/export.py` at line 9, used by 0 other production files.

- The map holds no bound or scoped call to it.
- Calls 2 definitions at 2 sites: `CatalogView` in `sim/src/observatory/catalog/loader.py` (scoped), `CatalogView.top` in `sim/src/observatory/catalog/loader.py` (scoped).

### `rebuild`

A function in `sim/src/observatory/tools/rebuild.py` at line 15, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: `main` in `sim/src/observatory/tools/rebuild.py` (scoped).
- Calls 5 definitions at 5 sites: `EphemerisService` in `sim/src/observatory/ephemeris/service.py` (scoped), `julian_day` in `sim/src/observatory/ephemeris/timescale.py` (scoped), `EphemerisService.bodies` in `sim/src/observatory/ephemeris/service.py` (scoped), and 2 more.

### `main`

A function in `sim/src/observatory/tools/rebuild.py` at line 33, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: the top level of `sim/src/observatory/tools/rebuild.py` (scoped).
- Calls 1 definition at 1 site: `rebuild` in `sim/src/observatory/tools/rebuild.py` (scoped).

## Examples

No test in the map calls a definition of its core files.
