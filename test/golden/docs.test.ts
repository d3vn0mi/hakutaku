// hakutaku docs on the observatory sample, pinned. The docs are generated from the sample's
// standard store, through a fixed host, with the explain files of test/golden/docs/explain/ in
// place, and every file must equal test/golden/docs/observatory/<path> byte for byte, with no
// file missing and none extra. The manifest's hakutaku version is written as "<version>", so a
// release does not change the golden files. With HAKUTAKU_GOLDEN_UPDATE=1 (npm run
// golden:update) the tree is written instead, and a person reads every diff before it is
// committed.
//
// Run `node dist/cli/main.js engines install --yes` once first: the store is built with the
// engines' Python. Where that Python does not start the test is skipped, and in CI it fails.
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  applyOutput,
  buildDocs,
  LEVELS,
  readExplain,
  scanOutput,
} from "../../src/docgen/index.js";
import { INFERRED } from "../../src/docgen/slots.js";
import type { Host } from "../../src/tools/index.js";
import { HAKUTAKU_VERSION } from "../../src/version.js";
import { fixedHost } from "../helpers/fixed-host.js";
import { requireInCI } from "../helpers/live.js";
import { samplePythonProbe, sampleStore } from "../helpers/sample.js";

const REPO = "observatory";
const UPDATE = process.env.HAKUTAKU_GOLDEN_UPDATE === "1";
const DIR = fileURLToPath(new URL("./docs/", import.meta.url));
const GOLDEN = join(DIR, REPO);
const EXPLAIN = join(DIR, "explain");
const PYTHON = samplePythonProbe();
const BUILD_TIMEOUT = 600_000;

let host: Host | undefined;
const made: string[] = [];

beforeAll(async () => {
  if (!PYTHON.ok) return;
  host = fixedHost({ [REPO]: await sampleStore("standard") });
}, BUILD_TIMEOUT);

afterAll(() => {
  if (host !== undefined) {
    const store = host.open(undefined, REPO);
    if (!("code" in store)) store.close();
  }
  for (const dir of made.splice(0))
    rmSync(dir, { recursive: true, force: true });
});

// The docs of the sample written into a fresh directory, which is returned.
function generate(h: Host): string {
  const out = mkdtempSync(join(tmpdir(), "hakutaku-golden-docs-"));
  made.push(out);
  if (existsSync(EXPLAIN))
    cpSync(EXPLAIN, join(out, "explain"), { recursive: true });
  const state = scanOutput(out);
  const built = buildDocs({
    host: h,
    repo: REPO,
    levels: LEVELS,
    kept: state.kept(LEVELS),
    explain: readExplain(join(out, "explain")),
    onInternalError: (err) => {
      throw err;
    },
  });
  if (!built.ok) throw new Error(`docs failed: ${JSON.stringify(built.error)}`);
  applyOutput(out, state, built.files, { force: false, levels: LEVELS });
  return out;
}

// The paths, relative to dir, of every file under it, explain/ left out, in path order.
function filesUnder(dir: string, under = ""): string[] {
  return readdirSync(join(dir, under), { withFileTypes: true })
    .flatMap((e) => {
      const path = under === "" ? e.name : `${under}/${e.name}`;
      if (path === "explain") return [];
      return e.isDirectory() ? filesUnder(dir, path) : [path];
    })
    .sort();
}

// A file as its golden copy holds it: the manifest's version as "<version>".
function goldenText(path: string, text: string): string {
  if (path !== "manifest.json") return text;
  const version = `  "hakutaku": ${JSON.stringify(HAKUTAKU_VERSION)},\n`;
  expect(text).toContain(version);
  return text.replace(version, '  "hakutaku": "<version>",\n');
}

it("writes the golden docs of the sample", (ctx) => {
  requireInCI(ctx, PYTHON);
  if (host === undefined) throw new Error("no store was built");
  const out = generate(host);
  const paths = filesUnder(out);
  if (UPDATE) {
    rmSync(GOLDEN, { recursive: true, force: true });
    for (const path of paths) {
      const file = join(GOLDEN, path);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(
        file,
        goldenText(path, readFileSync(join(out, path), "utf8")),
      );
    }
    return;
  }
  expect(paths, "the files of test/golden/docs/observatory/").toEqual(
    filesUnder(GOLDEN),
  );
  for (const path of paths) {
    expect(
      goldenText(path, readFileSync(join(out, path), "utf8")),
      `test/golden/docs/${REPO}/${path}`,
    ).toBe(readFileSync(join(GOLDEN, path), "utf8"));
  }
});

it("writes the same tree twice", (ctx) => {
  requireInCI(ctx, PYTHON);
  if (host === undefined) throw new Error("no store was built");
  const a = generate(host);
  const b = generate(host);
  const paths = filesUnder(a);
  expect(filesUnder(b)).toEqual(paths);
  for (const path of paths) {
    expect(readFileSync(join(b, path), "utf8"), path).toBe(
      readFileSync(join(a, path), "utf8"),
    );
  }
});

// The explain fixtures put MODEL-SENTINEL in every place model text can go, and
// BAD-SENTINEL in a file hakutaku refuses: every line holding the first sits in a block quote
// that hakutaku opened, and the second appears nowhere.
it("writes model text only inside the blocks hakutaku opens", (ctx) => {
  requireInCI(ctx, PYTHON);
  if (host === undefined) throw new Error("no store was built");
  const out = generate(host);
  let seen = 0;
  for (const path of filesUnder(out)) {
    const text = readFileSync(join(out, path), "utf8");
    expect(text.replace(/\\/g, ""), path).not.toContain("BAD-SENTINEL");
    // the manifest holds hop notes as JSON data; the block rule is the Markdown pages'
    if (!path.endsWith(".md")) continue;
    let inBlock = false;
    for (const line of text.split("\n")) {
      if (line === `> ${INFERRED}`) inBlock = true;
      else if (!line.startsWith(">")) inBlock = false;
      if (line.replace(/\\/g, "").includes("MODEL-SENTINEL")) {
        seen += 1;
        expect(inBlock, `${path}: ${line}`).toBe(true);
      }
    }
  }
  // the fixtures hold it in 13 lines once rendered: 8 in the summaries (the break-out attempts
  // make one paragraph), and in the data flow 4 hop lines and its prose
  expect(seen).toBe(13);
});
