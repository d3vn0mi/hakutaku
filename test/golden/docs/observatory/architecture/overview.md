<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Architecture overview

`observatory` holds 71 production files and 38 test files, 2815 lines in all, in 19 components. Files by language: JavaScript 3, Python 37, shell 4, TypeScript 65.

## Summary

> **Inferred.** A model wrote this from the code; check it before relying on it.
>
> **Stale.** The code it covers changed after it was written.
>
> Observatory computes where the planets are and draws the sky they are in\. MODEL\-SENTINEL

## Components and how they depend on each other

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["web/src/sky/"]
  n1["web/app/"]
  n2["web/src/orbits/"]
  n3["sim/src/observatory/ephemeris/"]
  n4["sim/src/observatory/sky/"]
  n5["web/src/api/"]
  n6["web/src/time/"]
  n7["web/src/format/"]
  n8["web/src/cli/"]
  n9["sim/src/observatory/tools/"]
  n10["sim/src/observatory/catalog/"]
  n11["sim/src/observatory/"]
  n1 -->|"8"| n0
  n0 -->|"6"| n2
  n4 -->|"3"| n3
  n9 -->|"2"| n3
  n1 -->|"2"| n7
  n5 -->|"2"| n2
  n8 -->|"2"| n7
  n11 -->|"1"| n3
  n3 -->|"1"| n11
  n3 -->|"1"| n4
  n4 -->|"1"| n10
  n9 -->|"1"| n10
  n1 -->|"1"| n6
  n5 -->|"1"| n6
  n8 -->|"1"| n0
  n0 -->|"1"| n5
  n0 -->|"1"| n6
  n6 -->|"1"| n2
```

12 of 19 components are drawn: those the most imports between components touch. 7 components left out of the diagram; every one is listed below.

| Component | Files | Tests | Core files | Entry points | Lines |
| --- | --- | --- | --- | --- | --- |
| `web/src/orbits/` | 5 | 4 | 3 | 0 | 222 |
| `sim/src/observatory/ephemeris/` | 9 | 0 | 4 | 1 | 348 |
| `web/src/sky/` | 16 | 7 | 6 | 0 | 667 |
| `scripts/` | 4 | 0 | 1 | 2 | 107 |
| `web/src/api/` | 5 | 4 | 1 | 0 | 257 |
| `sim/src/observatory/catalog/` | 4 | 0 | 3 | 0 | 67 |
| `web/src/time/` | 2 | 2 | 1 | 0 | 88 |
| `web/src/plugins/` | 2 | 2 | 1 | 0 | 112 |
| `plugins/aurora/` | 2 | 1 | 1 | 1 | 63 |
| `web/src/format/` | 2 | 2 | 1 | 0 | 101 |
| `sim/src/observatory/` | 3 | 0 | 1 | 1 | 34 |
| `sim/src/observatory/sky/` | 5 | 0 | 1 | 0 | 102 |
| `web/src/cli/` | 2 | 2 | 1 | 1 | 86 |
| `sim/src/observatory/tools/` | 3 | 0 | 1 | 1 | 60 |
| `web/app/` | 3 | 0 | 1 | 2 | 99 |
| `web/` | 2 | 0 | 1 | 0 | 22 |
| `web/scripts/` | 2 | 0 | 1 | 1 | 39 |
| `sim/tests/` | 0 | 13 | 0 | 0 | 319 |
| `web/src/testing/` | 0 | 1 | 0 | 0 | 22 |

## Imports between components

| From | To | Imports |
| --- | --- | --- |
| `web/app/` | `web/src/sky/` | 8 |
| `web/src/sky/` | `web/src/orbits/` | 6 |
| `sim/src/observatory/sky/` | `sim/src/observatory/ephemeris/` | 3 |
| `sim/src/observatory/tools/` | `sim/src/observatory/ephemeris/` | 2 |
| `web/app/` | `web/src/format/` | 2 |
| `web/src/api/` | `web/src/orbits/` | 2 |
| `web/src/cli/` | `web/src/format/` | 2 |
| `sim/src/observatory/` | `sim/src/observatory/ephemeris/` | 1 |
| `sim/src/observatory/ephemeris/` | `sim/src/observatory/` | 1 |
| `sim/src/observatory/ephemeris/` | `sim/src/observatory/sky/` | 1 |
| `sim/src/observatory/sky/` | `sim/src/observatory/catalog/` | 1 |
| `sim/src/observatory/tools/` | `sim/src/observatory/catalog/` | 1 |
| `web/app/` | `web/src/plugins/` | 1 |
| `web/app/` | `web/src/time/` | 1 |
| `web/src/api/` | `web/src/time/` | 1 |
| `web/src/cli/` | `web/src/sky/` | 1 |
| `web/src/sky/` | `web/src/api/` | 1 |
| `web/src/sky/` | `web/src/time/` | 1 |
| `web/src/time/` | `web/src/orbits/` | 1 |

## The core set

The core set is the 29 production files, of 71, that together carry at least 50% of the import graph's PageRank: the files the rest of the code depends on most. By dependents rank:

| Rank | File | Imported by |
| --- | --- | --- |
| 1 | `web/src/orbits/constants.ts` | 5 |
| 2 | `sim/src/observatory/ephemeris/timescale.py` | 11 |
| 3 | `web/src/sky/planets.ts` | 4 |
| 4 | `web/src/sky/catalog.ts` | 9 |
| 5 | `web/src/orbits/units.ts` | 5 |
| 6 | `scripts/lib/common.sh` | 3 |
| 7 | `web/src/sky/canvas.ts` | 5 |
| 8 | `web/src/orbits/kepler.ts` | 5 |
| 9 | `sim/src/observatory/ephemeris/interpolate.py` | 3 |
| 10 | `sim/src/observatory/ephemeris/service.py` | 4 |
| 11 | `web/src/sky/projection.ts` | 5 |
| 12 | `web/src/api/types.ts` | 2 |
| 13 | `web/src/sky/body.ts` | 3 |
| 14 | `sim/src/observatory/ephemeris/planets.py` | 4 |
| 15 | `sim/src/observatory/catalog/loader.py` | 3 |
| 16 | `web/src/time/clock.ts` | 3 |
| 17 | `web/src/plugins/registry.ts` | 2 |
| 18 | `web/src/sky/colors.ts` | 3 |
| 19 | `sim/src/observatory/catalog/magnitudes.py` | 2 |
| 20 | `sim/src/observatory/catalog/stars.py` | 2 |
| 21 | `plugins/aurora/forecast.ts` | 2 |
| 24 | `web/src/format/angles.ts` | 4 |
| 32 | `sim/src/observatory/config.py` | 1 |
| 35 | `sim/src/observatory/sky/tonight.py` | 2 |
| 40 | `web/src/cli/csv.ts` | 2 |
| 61 | `sim/src/observatory/tools/__init__.py` | 0 |
| 64 | `web/app/api/stars/route.ts` | 0 |
| 67 | `web/next.config.mjs` | 0 |
| 68 | `web/scripts/build-catalog.mjs` | 0 |
