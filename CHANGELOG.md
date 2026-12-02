# Changelog

hakutaku follows semantic versioning, and stays at 0.x until the tool contract is frozen.

## 0.1.1

### Fixed

- The profile generator no longer takes a directory without an `__init__.py` inside a regular package for a root of its own (#31). Python reads such a directory as part of the package, so the files below it are now named from the package: an import of one of them reaches its file, not the package's `__init__.py`, and an import of a third-party package is no longer matched to a package of the repository that bears its name. A profile written by 0.1.0 keeps its old roots, because `hakutaku map` reuses a profile that exists. Regenerate it with `hakutaku profile <repo>`, apply your own edits to it again, then run `hakutaku map`.
- The blind spot `<n> Python files have imports that come from hakutaku's own resolver, not grimp` can count more files than before. grimp does not read a directory without an `__init__.py` inside a package, whatever the roots; it read the packages below such a directory only because 0.1.0 made them top-level, and now the resolver reads their imports. The count says which engine read a file, not how well its imports resolved.
- The viewer's API answers `POST tool/code_repos`, which takes no `repo`. It refused the call with 422, because it added the repo it mounts to every call that named none.
- hakutaku knows the standard-library modules that Python 3.14 and 3.15 added: `annotationlib`, `compression` and `profiling`. An import of one is labelled `python`, not `pypi`. A package of the repository that bears one of these names is now left out of grimp's input, as a package named for an older standard-library module already was, so that a build does not depend on whether the Python that runs it holds the module. hakutaku's own resolver reads its imports, and the blind spot that counts such files counts them.

### Added

- The library exports `cleanReason`, which cleans a build's reason for display: the home directory becomes `~`, and what looks like a secret is redacted. A host that builds its own `Host` from `readAttempt` can clean the reasons it hands back with it, as hakutaku's own host does.

### Changed

- The README names a limit of deep detail: the Pyright inside scip-python 0.6.8 reads Python 3.13 and later as 3.11, so a branch gated on `sys.version_info >= (3, 12)` or later reads as not taken, and a call can bind to the definition on the `else` branch. The interpreter is the `python3` that was first on your `PATH` when the engines were installed; install them with a Python from 3.10 to 3.12 first on it.

## 0.1.0

The first public release.

- `hakutaku map` builds one SQLite store for a repository at one commit: its files, imports, definitions, labelled callers, metrics, entry points and recent history. Nothing from the repository runs.
- Thirteen `code_*` tools, the same in the MCP server (`hakutaku mcp`, over stdio), in `hakutaku query` and in the library.
- `hakutaku view`, the local viewer: depth levels, lenses, Find, highlighted source and the Agent tab. `--export` writes one self-contained page.
- Callers for TypeScript, JavaScript and Python; shell at the level of names; other languages as files.
- Engines installed from a hash-pinned lock: scip-typescript, dependency-cruiser, ast-grep and grimp, with scip-python at deep detail.
- Linux and macOS, on Node.js 22.16 or later.
- Renovate replaces Dependabot: it lists each dependency update on its dashboard once that release is 14 days old, and the maintainer applies it.
