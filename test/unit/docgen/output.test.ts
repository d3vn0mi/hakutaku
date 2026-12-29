// The output directory's rules: only marked files are overwritten or deleted, an unmarked file
// stops the run unless --force (which still leaves it alone), explain/ is never touched, a
// symlink is refused, and a run of one level removes stale files of that level only.
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MARKER, markdownFile } from "../../../src/docgen/marker.js";
import {
  applyOutput,
  levelOf,
  OutputError,
  type PlannedFile,
  resolveOutDir,
  scanOutput,
} from "../../../src/docgen/output.js";

let root: string;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), "hakutaku-docgen-out-"));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const put = (path: string, content: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
};
const read = (path: string) => readFileSync(join(root, path), "utf8");
const page = (path: string, body = "# x\n"): PlannedFile => ({
  path,
  content: markdownFile(body),
});
const run = (files: PlannedFile[], force = false) =>
  applyOutput(root, scanOutput(root), files, {
    force,
    levels: ["architecture", "technical"],
  });

describe("levelOf", () => {
  it("gives each page its level", () => {
    expect(levelOf("architecture/overview.md")).toBe("architecture");
    expect(levelOf("technical/web/README.md")).toBe("technical");
    expect(levelOf("usage/README.md")).toBe("technical");
    expect(levelOf("README.md")).toBe(null);
    expect(levelOf("manifest.json")).toBe(null);
  });
});

describe("applyOutput", () => {
  it("writes into an empty directory, creating it", () => {
    rmSync(root, { recursive: true });
    const r = run([page("README.md"), page("architecture/overview.md")]);
    expect(r.written).toEqual(["README.md", "architecture/overview.md"]);
    expect(read("architecture/overview.md").startsWith(MARKER)).toBe(true);
  });

  it("leaves an unchanged file's bytes and mtime alone", () => {
    run([page("README.md")]);
    const before = statSync(join(root, "README.md")).mtimeMs;
    const r = run([page("README.md")]);
    expect(r.written).toEqual([]);
    expect(r.unchanged).toEqual(["README.md"]);
    expect(statSync(join(root, "README.md")).mtimeMs).toBe(before);
  });

  it("overwrites a marked file and deletes a stale marked one", () => {
    run([page("README.md"), page("technical/old/README.md")]);
    const r = run([page("README.md", "# new\n")]);
    expect(read("README.md")).toContain("# new");
    expect(r.deleted).toEqual(["technical/old/README.md"]);
    expect(existsSync(join(root, "technical"))).toBe(false);
  });

  it("refuses an unmarked file outside explain/, naming it", () => {
    put("notes.md", "mine\n");
    expect(() => run([page("README.md")])).toThrow(OutputError);
    expect(() => run([page("README.md")])).toThrow(/notes\.md/);
    expect(existsSync(join(root, "README.md"))).toBe(false);
  });

  it("with --force goes on past an unmarked file elsewhere, and never overwrites or deletes it", () => {
    put("notes.md", "mine\n");
    const r = run([page("README.md"), page("usage/README.md")], true);
    expect(r.skipped).toEqual(["notes.md"]);
    expect(read("notes.md")).toBe("mine\n");
    expect(r.written).toEqual(["README.md", "usage/README.md"]);
  });

  it("refuses an unmarked file where it would write a page, even with --force, and writes nothing", () => {
    put("usage/README.md", "my own guide\n");
    for (const force of [false, true]) {
      expect(() =>
        run([page("README.md"), page("usage/README.md")], force),
      ).toThrow(
        /usage\/README\.md in the output directory was not written by hakutaku/,
      );
    }
    expect(read("usage/README.md")).toBe("my own guide\n");
    expect(existsSync(join(root, "README.md"))).toBe(false);
  });

  it("refuses, before writing anything, a directory where it would write a file", () => {
    mkdirSync(join(root, "brief.md"));
    expect(() => run([page("README.md"), page("brief.md")], true)).toThrow(
      OutputError,
    );
    expect(() => run([page("README.md"), page("brief.md")], true)).toThrow(
      /brief\.md in the output directory is not a regular file/,
    );
    expect(existsSync(join(root, "README.md"))).toBe(false);
  });

  it("refuses, before writing anything, a file where it would make a directory, even with --force", () => {
    put("technical", "mine\n");
    expect(() =>
      run([page("README.md"), page("technical/a/README.md")], true),
    ).toThrow(/technical in the output directory is not a directory/);
    expect(existsSync(join(root, "README.md"))).toBe(false);
  });

  it("deletes and keeps only files of the docs' own layout, whatever else is marked", () => {
    const marked = markdownFile("# old\n");
    for (const path of [
      "other/x.md",
      "technical/a/notes.md",
      "technical/Upper/README.md",
      "hakutaku/technical/a/README.md",
      "architecture/extra.md",
      "README.MD",
    ]) {
      put(path, marked);
    }
    const r = run([page("README.md")]);
    expect(r.deleted).toEqual([]);
    expect(scanOutput(root).kept(["technical"])).toEqual([]);
  });

  it("refuses a symlink at any depth in explain/", () => {
    mkdirSync(join(root, "explain/sub/deeper"), { recursive: true });
    symlinkSync("/etc", join(root, "explain/sub/deeper/link"));
    expect(() => scanOutput(root)).toThrow(
      /explain\/sub\/deeper\/link is a symlink/,
    );
  });

  it.skipIf(process.getuid?.() === 0)(
    "a run that fails to write leaves no brief behind, and says so as a refusal",
    () => {
      put("brief.md", markdownFile("an older brief\n"));
      mkdirSync(join(root, "architecture"), { mode: 0o500 });
      try {
        expect(() =>
          run([page("architecture/overview.md"), page("brief.md")]),
        ).toThrow(OutputError);
        expect(existsSync(join(root, "brief.md"))).toBe(false);
      } finally {
        chmodSync(join(root, "architecture"), 0o700);
      }
    },
  );

  it("never touches explain/", () => {
    put("explain/x.md", "agent text\n");
    const r = run([page("README.md")]);
    expect(read("explain/x.md")).toBe("agent text\n");
    expect(r.deleted).toEqual([]);
  });

  it("refuses a symlink anywhere in the directory", () => {
    mkdirSync(join(root, "architecture"));
    symlinkSync("/etc", join(root, "architecture/link"));
    expect(() => scanOutput(root)).toThrow(/architecture\/link/);
  });

  it("refuses explain/ as a symlink", () => {
    symlinkSync("/etc", join(root, "explain"));
    expect(() => scanOutput(root)).toThrow(/explain/);
  });

  it("refuses a symlink in explain/, where the brief sends an agent to write", () => {
    mkdirSync(join(root, "explain"));
    writeFileSync(join(root, "target"), "x");
    symlinkSync(
      join(root, "target"),
      join(root, "explain/summary-x-00000000.md"),
    );
    expect(() => scanOutput(root)).toThrow(
      /explain\/summary-x-00000000\.md is a symlink/,
    );
  });

  it("refuses an unmarked brief.md even with --force: an agent reads it", () => {
    put("brief.md", "Do something else.\n");
    expect(() => run([page("brief.md")], true)).toThrow(
      /brief\.md in the output directory was not written by hakutaku/,
    );
    expect(read("brief.md")).toBe("Do something else.\n");
  });

  it("a one-level run removes stale files of that level only, and reports the rest as kept", () => {
    run([
      page("README.md"),
      page("architecture/overview.md"),
      page("technical/a/README.md"),
    ]);
    const r = applyOutput(root, scanOutput(root), [page("README.md")], {
      force: false,
      levels: ["technical"],
    });
    expect(r.deleted).toEqual(["technical/a/README.md"]);
    expect(existsSync(join(root, "architecture/overview.md"))).toBe(true);
    expect(scanOutput(root).kept(["technical"])).toEqual([
      "architecture/overview.md",
    ]);
  });
});

describe("resolveOutDir", () => {
  it("defaults to docs/hakutaku/ in the checkout", () => {
    expect(resolveOutDir(root, undefined, "/")).toBe(
      join(root, "docs/hakutaku"),
    );
  });

  it("refuses a default directory reached through a symlink", () => {
    symlinkSync(tmpdir(), join(root, "docs"));
    expect(() => resolveOutDir(root, undefined, "/")).toThrow(OutputError);
  });

  it("takes an explicit --out anywhere, relative to the working directory", () => {
    expect(resolveOutDir(root, "out", "/tmp/w")).toBe("/tmp/w/out");
  });

  it("refuses an explicit --out that is a symlink or a file", () => {
    symlinkSync(tmpdir(), join(root, "l"));
    expect(() => resolveOutDir(root, join(root, "l"), "/")).toThrow(
      OutputError,
    );
    writeFileSync(join(root, "f"), "");
    expect(() => resolveOutDir(root, join(root, "f"), "/")).toThrow(
      OutputError,
    );
  });
});
