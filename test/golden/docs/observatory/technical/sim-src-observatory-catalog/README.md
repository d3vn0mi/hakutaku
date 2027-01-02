<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Component `sim/src/observatory/catalog/`

`sim/src/observatory/catalog/` holds 4 production files and 0 test files, 67 lines in all. 3 of its files are in the core set, and none is an entry point.

## Summary

*No explanation is written for this yet: [the brief](../../brief.md) asks an agent for it, in `explain/summary-sim-src-observatory-catalog-cb17adce.md` against the source hash `1d435ef72d5fc2a6556c9534158138f51f3957e73dbd259daf7a6db099877349`.*

## Neighbourhood

An arrow is a component whose production files import another's; its label counts the imports.

```mermaid
flowchart LR
  n0["sim/src/observatory/catalog/"]
  n1["sim/src/observatory/sky/"]
  n2["sim/src/observatory/tools/"]
  n1 -->|"1"| n0
  n2 -->|"1"| n0
```

Every one of its 2 neighbours is drawn.

Its production files import no other component's files.

| Imported by | Imports |
| --- | --- |
| [sim\/src\/observatory\/sky\/](../sim-src-observatory-sky/README.md) | 1 |
| [sim\/src\/observatory\/tools\/](../sim-src-observatory-tools/README.md) | 1 |

## Files

Production files, the most depended-on first:

| File | Lines | Rank | Imported by | Core |
| --- | --- | --- | --- | --- |
| `sim/src/observatory/catalog/loader.py` | 21 | 15 | 3 | yes |
| `sim/src/observatory/catalog/magnitudes.py` | 20 | 19 | 2 | yes |
| `sim/src/observatory/catalog/stars.py` | 25 | 20 | 2 | yes |
| `sim/src/observatory/catalog/__init__.py` | 1 | 58 | 0 | no |

It holds no test file.

## Entry points

None of its files is an entry point.

## Definitions

The 8 most used of its 11 definitions, the most used first. Callers are counted as `code_callers` counts them by default: bound and scoped calls, tests included, name matches left out. Calls are the bound and scoped calls the map stores.

### `CatalogView`

A class in `sim/src/observatory/catalog/loader.py` at line 7, used by 2 other production files.

- Called at 5 sites from 4 definitions in 3 files: 0 bound, 5 scoped. The strongest: `tonight` in `sim/src/observatory/sky/tonight.py` (scoped), `export_csv` in `sim/src/observatory/tools/export.py` (scoped), `test_a_city_sky_shows_fewer_stars` in `sim/tests/test_catalog.py` (scoped), and 1 more.
- It calls no definition the map binds.

### `CatalogView.top`

A method in `sim/src/observatory/catalog/loader.py` at line 16, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: `export_csv` in `sim/src/observatory/tools/export.py` (scoped), `test_finds_a_star_in_any_case` in `sim/tests/test_catalog.py` (scoped).
- It calls no definition the map binds.

### `limiting_magnitude`

A function in `sim/src/observatory/catalog/magnitudes.py` at line 9, used by 1 other production file.

- Called at 5 sites from 2 definitions in 2 files: 0 bound, 5 scoped. The strongest: `CatalogView.__init__` in `sim/src/observatory/catalog/loader.py` (scoped), `test_limits_clamp_to_the_scale` in `sim/tests/test_catalog.py` (scoped).
- It calls no definition the map binds.

### `load_catalog`

A function in `sim/src/observatory/catalog/stars.py` at line 18, used by 1 other production file.

- Called at 2 sites from 2 definitions in 2 files: 0 bound, 2 scoped. The strongest: `CatalogView.__init__` in `sim/src/observatory/catalog/loader.py` (scoped), `test_loads_the_catalog_brightest_first` in `sim/tests/test_catalog.py` (scoped).
- Calls 1 definition at 1 site: `Star` in `sim/src/observatory/catalog/stars.py` (scoped).

### `CatalogView.__init__`

A method in `sim/src/observatory/catalog/loader.py` at line 10, used by 0 other production files.

- The map holds no bound or scoped call to it.
- Calls 2 definitions at 2 sites: `limiting_magnitude` in `sim/src/observatory/catalog/magnitudes.py` (scoped), `load_catalog` in `sim/src/observatory/catalog/stars.py` (scoped).

### `CatalogView.find`

A method in `sim/src/observatory/catalog/loader.py` at line 19, used by 0 other production files.

- Called at 2 sites from 1 definition in 1 file: 0 bound, 2 scoped. The strongest: `test_finds_a_star_in_any_case` in `sim/tests/test_catalog.py` (scoped).
- It calls no definition the map binds.

### `BORTLE_LIMITS`

A constant in `sim/src/observatory/catalog/magnitudes.py` at line 6, used by 0 other production files.

- A constant is used, not called: `code_references` lists its uses.

### `flux_ratio`

A function in `sim/src/observatory/catalog/magnitudes.py` at line 13, used by 0 other production files.

- Called at 1 site from 1 definition in 1 file: 0 bound, 1 scoped. The strongest: `test_five_magnitudes_are_a_hundred_times` in `sim/tests/test_catalog.py` (scoped).
- It calls no definition the map binds.

## Examples

Lines from the tests that call its core definitions, as the map stores them, secrets redacted:

### `CatalogView`, called in `sim/tests/test_catalog.py` at line 15

```python

def test_a_city_sky_shows_fewer_stars():
    dark = CatalogView(1)
    city = CatalogView(9, stars=[Star("Faint", 0.0, 0.0, 4.0), Star("Vega", 279.2, 38.8, 0.03)])
    assert [s.name for s in city.stars] == ["Vega"]
    assert len(dark.stars) >= len(city.stars)
```

### `CatalogView.top`, called in `sim/tests/test_catalog.py` at line 25

```python
    assert view.find("vega").magnitude == pytest.approx(0.03)
    assert view.find("Polaris") is None
    assert [s.name for s in view.top(2)] == ["Sirius", "Canopus"]


def test_five_magnitudes_are_a_hundred_times():
    assert flux_ratio(0, 5) == pytest.approx(100)
```

### `limiting_magnitude`, called in `sim/tests/test_catalog.py` at line 37

```python

def test_limits_clamp_to_the_scale():
    assert limiting_magnitude(0) == limiting_magnitude(1)
    assert limiting_magnitude(12) == limiting_magnitude(9)
```
