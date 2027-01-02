<!-- Written by hakutaku docs. Edits here are lost on the next run: write explanations in explain/ instead. -->
# Data flows

> **Inferred.** Everything on this page was written by a model from the code, not read from the map. Each flow's steps are checked against the map and marked confirmed or inferred, but the flow as a whole is the model's reading: check it before relying on it.

One flow for each entry point the overview lists: how data moves from where the system starts. A solid arrow is a step the map confirms with an edge; a dashed one is a step only the model saw.

## `sim/src/observatory/ephemeris/cli.py#main`

A Python console script, launched by `sim/pyproject.toml` at its line 13.

> **Inferred.** A model wrote this from the code; check it before relying on it.
>
> **Stale.** The code it covers changed after it was written.
>
> 1. [sim\/src\/observatory\/ephemeris\/cli\.py\#main](../technical/sim-src-observatory-ephemeris/README.md) to [sim\/src\/observatory\/ephemeris\/cli\.py\#print\_table](../technical/sim-src-observatory-ephemeris/README.md): confirmed by the map, a call. The table command hands the body and the day count to print\_table\. MODEL\-SENTINEL
> 2. [sim\/src\/observatory\/ephemeris\/cli\.py\#print\_table](../technical/sim-src-observatory-ephemeris/README.md) to [sim\/src\/observatory\/ephemeris\/service\.py\#EphemerisService\.where](../technical/sim-src-observatory-ephemeris/README.md): confirmed by the map, a call. Each day asks the service where the body is\. MODEL\-SENTINEL
> 3. [sim\/src\/observatory\/ephemeris\/cli\.py](../technical/sim-src-observatory-ephemeris/README.md) to [sim\/src\/observatory\/ephemeris\/service\.py](../technical/sim-src-observatory-ephemeris/README.md): confirmed by the map, an import. MODEL\-SENTINEL \`\`\` \<\/blockquote\> \[x\]\(javascript\:alert\(1\)\) \-\-\> \<b\>
> 4. [sim\/src\/observatory\/ephemeris\/service\.py\#EphemerisService\.where](../technical/sim-src-observatory-ephemeris/README.md) to [sim\/src\/observatory\/ephemeris\/table\.py](../technical/sim-src-observatory-ephemeris/README.md): inferred. The service reads its tables\. MODEL\-SENTINEL
>
> 1 hop is left out: it names something the map does not hold.
>
> ```mermaid
> flowchart LR
>   n0["sim/src/observatory/ephemeris/cli.py#35;main"]
>   n1["sim/src/observatory/ephemeris/cli.py#35;print_table"]
>   n2["sim/src/observatory/ephemeris/service.py#35;EphemerisService.where"]
>   n3["sim/src/observatory/ephemeris/cli.py"]
>   n4["sim/src/observatory/ephemeris/service.py"]
>   n5["sim/src/observatory/ephemeris/table.py"]
>   n0 -->|"1"| n1
>   n1 -->|"2"| n2
>   n3 -->|"3"| n4
>   n2 -.->|"4"| n5
> ```
>
> A table request runs from the console script through the service to its tables\. MODEL\-SENTINEL

## `sim/src/observatory/ephemeris/cli.py`

A container entry point, launched by `sim/Dockerfile` at its line 10.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-sim-src-observatory-ephemeris-cli-py-f4c86483.md` against the source hash `38a198daa1f8e5b67e602c772911561db42c1087540a066f62a8668f05c0aee1`.*

## `scripts/check-sky.sh`

A CI job, launched by `.github/workflows/sky.yml` at its line 16.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-scripts-check-sky-sh-79c57f95.md` against the source hash `f7d6627b57ceb93cc8efadf11499e807b5a411b45470ec76c434ee5bbba60aa0`.*

## `plugins/aurora/index.ts`

A plugin entry point, launched by `plugins/aurora/plugin.json` at its line 4.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-plugins-aurora-index-ts-ed2c461d.md` against the source hash `5e0a874f89b6a980860c8003a3bc9a6c4ff062901c95bd5f19823b2f927d363d`.*

## `scripts/sync-sky.sh`

A executable file with a shebang, launched by `scripts/sync-sky.sh` at its line 1.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-scripts-sync-sky-sh-7f24002b.md` against the source hash `a0b65b3d79aa96a71455f78aa2379fa795d7d235ff56af00110fbeedc323c956`.*

## `sim/src/observatory/__main__.py`

A Python main guard, launched by `sim/src/observatory/__main__.py` at its line 1.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-sim-src-observatory-__main__-py-4055468e.md` against the source hash `dee80dd2cbf83d991fd9dc8b0a108b33ae61275fdf8a8cbe638692fcbd09fe55`.*

## `sim/src/observatory/tools/rebuild.py`

A Python main guard, launched by `sim/src/observatory/tools/rebuild.py` at its line 42.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-sim-src-observatory-tools-rebuild-py-10e8d2f2.md` against the source hash `299dbc1cfe4ea9c2ded2ebc8e3ead283bd74c329c97c0bf05e156ab13906da37`.*

## `web/app/api/stars/route.ts`

A web route, launched by `web/app/api/stars/route.ts` at its line 1.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-web-app-api-stars-route-ts-ab1e461f.md` against the source hash `ba93879425b134f0182b1af095bb0bea3736f98381d7e6a906311ee789c9aef9`.*

## `web/app/page.tsx`

A web route, launched by `web/app/page.tsx` at its line 1.

*No explanation is written for this yet: [the brief](../brief.md) asks an agent for it, in `explain/data-flow-web-app-page-tsx-4147e421.md` against the source hash `84bc6f4bd904c0a1ab99cc5a9471c5d905a6b9f2189cd7aef0b280c67e25742e`.*
