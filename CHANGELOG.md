# Changelog

hakutaku follows semantic versioning, and stays at 0.x until the tool contract is frozen.

## Unreleased

### Added

- `hakutaku docs <id>` writes Markdown documentation of a mapped repository, from its store alone, into `docs/hakutaku` in its checkout or into `--out`. The architecture level holds an overview, the entry points, the data flows, a page on quality and one on the map's limits; the technical level a page for each component, with its files, definitions, neighbourhood and examples from its tests; and a usage guide says how each command, script and service is launched. Diagrams are Mermaid. `--level` writes one level, and `--force` goes on past files hakutaku did not write, which it leaves alone; one where hakutaku writes a page stops the run even then. hakutaku writes only files that carry its marker, and a second run of the same store changes nothing.
- Explanations: sections that need prose no map holds, a summary of the repository and of each component and a data flow from each entry point, are slots. hakutaku writes `brief.md` for an agent you run, which writes each one to `explain/<key>.md` against a source hash; the next run renders it, as a fixed Markdown subset, in a block marked as inferred, and marks it stale when its code changes or its target is renamed. A data flow is a list of steps between stable IDs, each checked against the map and shown as confirmed by a call or an import, as inferred, or left out. hakutaku still makes no model call.
- `manifest.json`, schema 1, holds what the docs hold as data: the pages and their diagrams, every slot with its status and hops, and a content hash that a commit of the docs alone does not change.
- Committed docs that `hakutaku docs` wrote are left out of the map: a manifest that is one `hakutaku docs` writes in full, and the marked pages it names at paths of the docs' own layout, and nothing else. `export.json` lists each folder under `generatedDocs`, and `code_search_text` gives the count as a blind spot, `<n> files of docs that hakutaku docs wrote are left out of the map`.
- A hostile case, `docs-markup`, checks that every generated page stays well-formed whatever the repository names its parts, and whatever an explanation file holds.
- [The docs guide](docs/docs.md).

## 0.1.3

0.1.3 is the first release since 0.1.1: it holds everything 0.1.2 was to ship, takes a fixed `hono` in the lock, and moves CI's macOS smoke test to another runner.

### Security

- This repository's lock takes `cross-spawn` 7.1.2, as 0.1.1 said it would. It fixes GHSA-ghv9-86vm-4v8m, GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f, three command or argument injections on Windows in the 7.0.6 that the MCP SDK pulled in. hakutaku was never affected: it runs on Linux and macOS, and imports only the SDK's server, never the stdio client that starts processes. 7.1.2 is inside the SDK's `^7.0.5`, so the published package does not change, and a fresh install already resolved it.
- This repository's lock takes `hono` 4.13.26. It fixes GHSA-fchq-xxfc-3c5m, a low advisory against the 4.13.19 that the MCP SDK pulled in: hono's AWS Lambda adapters put the `Host` header into the request URL without a check. hakutaku was never affected: neither it nor the SDK loads those adapters. The SDK takes `hono` `^4.11.4`, so the published package does not change, and a fresh install already resolved a fixed release. `npm audit` reports no vulnerability.

### Changed

- The viewer bundles version 3.1 of the IBM Plex Sans Condensed fonts, from `@ibm/plex-sans-condensed` 3.0.0: the same four Latin-1 files, light, regular, medium and semibold, under the same licence, with new currency and punctuation characters and corrected metrics for N and the letters drawn from it.
- Development tools move: vitest 5.1.2, Vite 8.4.1 for the test runner, Biome 2.6.9, Playwright 1.65.2 (Chromium 159, as before), `@axe-core/playwright` 4.14.1, `@types/node` 26.6.11, and CI's setup-node action v7.2.0. None of them changes what the build writes: `dist/` is the same but for the fonts above. Biome's `noDescendingSpecificity` is turned off: from 2.6.9 it reports the viewer's focus styles, which come first in the stylesheet on purpose and win on specificity wherever they stand.
- CI's Python 3.15 leg stays on 3.15.2 for this release.
- CI's macOS smoke test runs on an Intel runner, `macos-15-intel`, where it ran on `macos-latest`. GitHub's arm64 macOS runners were short, and the release run for 0.1.2 could not get one. The smoke now installs and runs the packed package on darwin-x64, and no longer on darwin-arm64.

## 0.1.2

Tagged, never published: its release run could not get a macOS runner. What it held ships in 0.1.3.

## 0.1.1

### Fixed

- The profile generator no longer takes a directory without an `__init__.py` inside a regular package for a root of its own (#31). Python reads such a directory as part of the package, so the files below it are now named from the package: an import of one of them reaches its file, not the package's `__init__.py`, and an import of a third-party package is no longer matched to a package of the repository that bears its name. A profile written by 0.1.0 keeps its old roots, because `hakutaku map` reuses a profile that exists. Regenerate it with `hakutaku profile <repo>`, apply your own edits to it again, then run `hakutaku map`.
- The blind spot `<n> Python files have imports that come from hakutaku's own resolver, not grimp` can count more files than before. grimp does not read a directory without an `__init__.py` inside a package, whatever the roots; it read the packages below such a directory only because 0.1.0 made them top-level, and now the resolver reads their imports. The count says which engine read a file, not how well its imports resolved.
- A module imported by its bare name from a sibling file in a directory that is not a package, which resolved only because pytest puts the test's own directory on the import path and the directory held a package, is now read as an external module of that name.
- The viewer's API answers `POST tool/code_repos`, which takes no `repo`. It refused the call with 422, because it added the repo it mounts to every call that named none.
- hakutaku knows the standard-library modules that Python 3.14 and 3.15 added: `annotationlib`, `compression` and `profiling`. An import of one is labelled `python`, not `pypi`. A package of the repository that bears one of these names is now left out of grimp's input, as a package named for an older standard-library module already was, so that a build does not depend on whether the Python that runs it holds the module. hakutaku's own resolver reads its imports, and the blind spot that counts such files counts them.

### Added

- The library exports `cleanReason`, which cleans a build's reason for display: the home directory becomes `~`, and what looks like a secret is redacted. A host that builds its own `Host` from `readAttempt` can clean the reasons it hands back with it, as hakutaku's own host does.

### Changed

- The first `hakutaku map` after the upgrade rebuilds each registered repository once, because the version is part of what decides whether a build is current.
- The README names a limit of deep detail: the Pyright inside scip-python 0.6.8 reads Python 3.13 and later as 3.11, so a branch gated on `sys.version_info >= (3, 12)` or later reads as not taken, and a call can bind to the definition on the `else` branch. The interpreter is the `python3` that was first on your `PATH` when the engines were installed; install them with a Python from 3.10 to 3.12 first on it.
- CI also runs the suite on Python 3.15.2, beside 3.12.16 on every Node, and holds the sample's content hash to one value across all four legs. The sample is built at standard detail, so that comparison covers grimp, ast-grep and scip-typescript; scip-python, which only runs at deep detail, has its own tests.
- Development tools move: Biome 2.6.8, Playwright 1.65.1 (Chromium 159), axe-core 4.14.1, Vite 8.3.8 for the test runner, and CI's upload-artifact and download-artifact actions. None of them changes what the build writes: `dist/` is the same under Vite 8 as under 7. Renovate's configuration moves to its dashboard object form, stops offering to pin `engines.node`, and offers sigma 3 updates only until the viewer's map is ported to sigma 4.

### Security

- `npm audit` reports GHSA-ghv9-86vm-4v8m, a command injection on Windows in `cross-spawn` 7.0.6, which the MCP SDK depends on. hakutaku is not affected. The flaw is Windows-only, and hakutaku runs on Linux and macOS. Only the SDK's stdio client starts processes with `cross-spawn`, and hakutaku imports only the SDK's server; its tests use the client. The package carries no lockfile, so an install resolves the SDK's `^7.0.5` to a fixed release. This repository's own lock takes `cross-spawn` 7.1.2 in 0.1.2, once that release is 14 days old, as every dependency does.

## 0.1.0

The first public release.

- `hakutaku map` builds one SQLite store for a repository at one commit: its files, imports, definitions, labelled callers, metrics, entry points and recent history. Nothing from the repository runs.
- Thirteen `code_*` tools, the same in the MCP server (`hakutaku mcp`, over stdio), in `hakutaku query` and in the library.
- `hakutaku view`, the local viewer: depth levels, lenses, Find, highlighted source and the Agent tab. `--export` writes one self-contained page.
- Callers for TypeScript, JavaScript and Python; shell at the level of names; other languages as files.
- Engines installed from a hash-pinned lock: scip-typescript, dependency-cruiser, ast-grep and grimp, with scip-python at deep detail.
- Linux and macOS, on Node.js 22.16 or later.
- Renovate replaces Dependabot: it lists each dependency update on its dashboard once that release is 14 days old, and the maintainer applies it.
