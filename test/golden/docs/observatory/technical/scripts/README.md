<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `scripts/`

`scripts/` holds 4 production files and 0 test files, 107 lines in all. 1 of its files is in the core set, and 2 are entry points.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-scripts-a3e5b0c9.md` against the source hash `272441939a3ed8bfd8a45a90e865aab119816bda43f3d353a9f96c87adaa41fe`.*

## Neighbourhood

No production file of another component imports its files, or is imported by them.

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `scripts/lib/common.sh` | 19 | 6 | 3 | yes |
| `scripts/check-sky.sh` | 33 | 29 | 1 | no |
| `scripts/backup-catalog.sh` | 19 | 54 | 0 | no |
| `scripts/sync-sky.sh` | 36 | 55 | 0 | no |

It holds no test file.

## Entry points

| Entry point | Kind | Launched by |
| --- | --- | --- |
| `scripts/check-sky.sh` | `ci` | `.github/workflows/sky.yml` line 16 |
| `scripts/sync-sky.sh` | `executable` | `scripts/sync-sky.sh` line 1 |
| `scripts/sync-sky.sh` | `script` | `web/package.json` line 14 |
| `scripts/sync-sky.sh` | `unit` | `deploy/observatory-sync.service` line 10 |

## Definitions

The 8 most used of its 9 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `log`

A function in `scripts/lib/common.sh` at line 4, used by 3 other production files.

- Called at 5 sites from 5 definitions in 4 files: 0 bound, 5 scoped. The strongest: `die` in `scripts/lib/common.sh` (scoped), the top level of `scripts/check-sky.sh` (scoped), the top level of `scripts/backup-catalog.sh` (scoped), and 2 more.
- It calls no definition the map binds.

### `data_dir`

A function in `scripts/lib/common.sh` at line 17, used by 3 other production files.

- Called at 3 sites from 3 definitions in 3 files: 0 bound, 3 scoped. The strongest: the top level of `scripts/check-sky.sh` (scoped), the top level of `scripts/backup-catalog.sh` (scoped), the top level of `scripts/sync-sky.sh` (scoped).
- It calls no definition the map binds.

### `die`

A function in `scripts/lib/common.sh` at line 8, used by 1 other production file.

- Called at 4 sites from 3 definitions in 2 files: 0 bound, 4 scoped. The strongest: `require` in `scripts/lib/common.sh` (scoped), `check_json` in `scripts/check-sky.sh` (scoped), `check_age` in `scripts/check-sky.sh` (scoped).
- Calls 1 definition at 1 site: `log` in `scripts/lib/common.sh` (scoped).

### `require`

A function in `scripts/lib/common.sh` at line 13, used by 1 other production file.

- Called at 2 sites from 1 definition in 1 file: 0 bound, 2 scoped. The strongest: the top level of `scripts/sync-sky.sh` (scoped).
- Calls 1 definition at 1 site: `die` in `scripts/lib/common.sh` (scoped).

### `prune`

A function in `scripts/backup-catalog.sh` at line 12, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: the top level of `scripts/backup-catalog.sh` (scoped).
- It calls no definition the map binds.

### `check_json`

A function in `scripts/check-sky.sh` at line 13, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: the top level of `scripts/check-sky.sh` (scoped).
- Calls 1 definition at 2 sites: `die` in `scripts/lib/common.sh` (scoped).

### `check_age`

A function in `scripts/check-sky.sh` at line 20, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: the top level of `scripts/check-sky.sh` (scoped).
- Calls 1 definition at 1 site: `die` in `scripts/lib/common.sh` (scoped).

### `say`

A function in `scripts/sync-sky.sh` at line 15, used by 0 other production files.

- Called at 2 sites from 1 definition in 1 file: 0 bound, 2 scoped. The strongest: the top level of `scripts/sync-sky.sh` (scoped).
- Calls 1 definition at 1 site: `log` in `scripts/lib/common.sh` (scoped).

## Examples

No test in the map calls a definition of its core files.
