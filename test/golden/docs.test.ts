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
  scanOutput,
} from "../../src/docgen/index.js";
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
