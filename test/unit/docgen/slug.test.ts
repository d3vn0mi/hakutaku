// Directory names for component pages: safe on every file system, the same on every run, and
// unchanged for a component when another one joins.
import { describe, expect, it } from "vitest";
import { slugs } from "../../../src/docgen/slug.js";

const of = (paths: string[]) => slugs(paths);

describe("slugs", () => {
  it("turns a component path into a lowercase name of safe characters", () => {
    const s = of(["web/src/sky/", "sim/Src/", "plugins/aurora v2/"]);
    expect(s.get("web/src/sky/")).toBe("web-src-sky");
    expect(s.get("sim/Src/")).toBe("sim-src");
    expect(s.get("plugins/aurora v2/")).toBe("plugins-aurora-v2");
  });

  it("names the root component and a name with no safe character", () => {
    const s = of(["./", "日本/"]);
    expect(s.get("./")).toBe("root");
    expect(s.get("日本/")).toBe("component");
  });

  it("keeps a Windows device name from being a name", () => {
    const s = of(["con/", "NUL/", "com1/", "lpt9/", "aux.x/", "console/"]);
    expect(s.get("con/")).toBe("con-dir");
    expect(s.get("NUL/")).toBe("nul-dir");
    expect(s.get("com1/")).toBe("com1-dir");
    expect(s.get("lpt9/")).toBe("lpt9-dir");
    // Windows reads a device name up to the first dot; the name keeps no dot
    expect(s.get("aux.x/")).toBe("aux-x");
    expect(s.get("console/")).toBe("console");
  });

  it("gives every member of a colliding group its own hashed name", () => {
    const two = of(["Web/", "web/", "data/"]);
    expect(two.get("data/")).toBe("data");
    const a = two.get("Web/") ?? "";
    const b = two.get("web/") ?? "";
    expect(a).toMatch(/^web--[0-9a-f]{8}$/);
    expect(b).toMatch(/^web--[0-9a-f]{8}$/);
    expect(a).not.toBe(b);
    // a third member leaves the first two as they were
    const three = of(["Web/", "web/", "WEB/", "data/"]);
    expect(three.get("Web/")).toBe(a);
    expect(three.get("web/")).toBe(b);
    expect(new Set(three.values()).size).toBe(4);
  });

  it("never gives a hashed name that another path's own name can take", () => {
    const first = of(["x/a/", "x-a/"]);
    const hashed = first.get("x/a/") ?? "";
    // a path named after that hashed name, with one hyphen or two, keeps a name of its own
    const crafted = hashed.replace("--", "-");
    const s = of(["x/a/", "x-a/", `${crafted}/`, `${hashed}/`]);
    expect(new Set(s.values()).size).toBe(4);
    expect(s.get("x/a/")).toBe(hashed);
  });

  it("lengthens the hash of names whose short hashes collide, so a crafted pair cannot fail the run", () => {
    // two paths that share a capped base name and the first 8 hex digits of their hash
    const a = `${"a".repeat(64)}iey/`;
    const b = `${"a".repeat(64)}1bf5/`;
    const s = of([a, b]);
    expect(new Set(s.values()).size).toBe(2);
    for (const name of s.values()) expect(name.length).toBeLessThanOrEqual(64);
    // and the same names in either order
    expect([...of([b, a])].sort()).toEqual([...s].sort());
  });

  it("lengthens colliding hashes across groups too, whose capped base names can meet", () => {
    // two groups, of base names that differ only past the cap a hashed name keeps, with one
    // member of each sharing the first 8 hex digits of their hash
    const a = "AAAaAAaAAAaAaAaAaaaaaaaaaaaaaaaaAAAaAAaAAAaAaAaAaaaaaaaaaaaac/";
    const b = "aAAAAAaAaaAaAaAAaaaaaaaaaaaaaaaaaAAAAAaAaaAaAaAAaaaaaaaaaaaab/";
    const paths = [a, `${"a".repeat(60)}c/`, b, `${"a".repeat(60)}b/`];
    const s = of(paths);
    expect(new Set(s.values()).size).toBe(4);
    expect([...of([...paths].reverse())].sort()).toEqual([...s].sort());
  });

  it("caps a long name", () => {
    const long = `${"a".repeat(200)}/`;
    expect((of([long]).get(long) ?? "").length).toBeLessThanOrEqual(64);
  });

  it("gives the same names in any input order", () => {
    const paths = ["b/", "A/", "a/", "./", "c d/"];
    expect([...of(paths)].sort()).toEqual([...of([...paths].reverse())].sort());
  });
});
