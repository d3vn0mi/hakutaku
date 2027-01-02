// The Markdown subset an explanation is written out in: paragraphs, lists, emphasis, inline code,
// fenced code and links hakutaku resolves. Everything else comes out as escaped text, and nothing
// in an explanation can leave the block hakutaku puts it in.
import { describe, expect, it } from "vitest";
import { quoted, renderSubset } from "../../../src/docgen/subset.js";

const NUL = String.fromCharCode(0);

// Links resolve only to "architecture/overview.md" and to the ID "r:lib/".
const link = (label: string, target: string): string | null =>
  target === "architecture/overview.md" || target === "r:lib/"
    ? `[${label}](ok.md)`
    : null;
const render = (body: string, headingLevel = 3) =>
  renderSubset(body, { headingLevel, link });

// The output with fenced blocks and code spans taken out, so what is left is text the reader's
// renderer parses as Markdown.
function outsideCode(md: string): string {
  const out: string[] = [];
  let fence: string | null = null;
  for (const line of md.split("\n")) {
    // CommonMark: a backtick fence's info string holds no backtick, so a line that starts with a
    // code span of three or more backticks is not a fence
    const open = /^(`{3,})[^`]*$/.exec(line);
    if (fence === null && open !== null) {
      fence = open[1];
      continue;
    }
    if (fence !== null) {
      if (line === fence) fence = null;
      continue;
    }
    out.push(withoutSpans(line));
  }
  if (fence !== null) throw new Error("an unclosed fence");
  return out.join("\n");
}

function withoutSpans(line: string): string {
  let out = "";
  let i = 0;
  while (i < line.length) {
    if (line[i] === "\\") {
      out += line.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (line[i] !== "`") {
      out += line[i];
      i += 1;
      continue;
    }
    let n = 0;
    while (line[i + n] === "`") n += 1;
    const run = "`".repeat(n);
    let j = i + n;
    let end = -1;
    while (j < line.length) {
      const k = line.indexOf(run, j);
      if (k < 0) break;
      if (line[k + n] !== "`" && line[k - 1] !== "`") {
        end = k;
        break;
      }
      j = k + 1;
    }
    if (end < 0) throw new Error(`an unclosed code span in ${line}`);
    i = end + n;
  }
  return out;
}

// Characters that would start HTML, a link or an image if left unescaped.
const unescaped = (text: string, c: string): boolean =>
  new RegExp(`(^|[^\\\\])${c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(
    text,
  );

describe("renderSubset", () => {
  it("keeps paragraphs, lists, emphasis and inline code", () => {
    expect(
      render(
        "The *catalog* is **sorted**.\nIt uses `brightest(n)`.\n\n- one\n- two\n\n3. three\n4. four",
      ),
    ).toBe(
      [
        "The *catalog* is **sorted**\\. It uses `brightest(n)`\\.",
        "",
        "- one",
        "- two",
        "",
        "1. three",
        "2. four",
      ].join("\n"),
    );
  });

  it("does not read an underscore inside a word as emphasis", () => {
    expect(render("call snake_case_name now")).toBe(
      "call snake\\_case\\_name now",
    );
  });

  it("keeps fenced code, with a fence its body cannot close", () => {
    expect(render("```ts\nconst a = 1;\n```\n")).toBe(
      "```ts\nconst a = 1;\n```",
    );
    expect(render("~~~\n```\n~~~")).toBe("````\n```\n````");
  });

  it("closes an unclosed fence", () => {
    expect(render("```\nleft open")).toBe("```\nleft open\n```");
  });

  it("drops an info string that is not a plain language name", () => {
    expect(render("```js onload=x\nx\n```")).toBe("```\nx\n```");
  });

  it("drops a language a renderer would draw as live content", () => {
    for (const lang of [
      "mermaid",
      "Mermaid",
      "math",
      "geojson",
      "topojson",
      "stl",
      "plantuml",
      "dot",
    ]) {
      expect(render(`\`\`\`${lang}\ngraph LR; a-->b\n\`\`\``)).toBe(
        "```\ngraph LR; a-->b\n```",
      );
    }
    expect(render("```TypeScript\nx\n```")).toBe("```typescript\nx\n```");
  });

  it("strips a closing run of # from a heading", () => {
    expect(render("# Title ##")).toBe("#### Title");
    expect(render("# C#")).toBe("#### C\\#");
    expect(render("# ###")).toBe("\\# \\#\\#\\#");
  });

  it("lowers headings under the slot's heading", () => {
    expect(render("# Top\n\n## Sub", 3)).toBe("#### Top\n\n##### Sub");
    expect(render("# Deep", 6)).toBe("###### Deep");
  });

  it("links only what the docs resolve, and writes other links as text", () => {
    expect(render("See [the overview](architecture/overview.md).")).toBe(
      "See [the overview](ok.md)\\.",
    );
    expect(render("See [lib](r:lib/).")).toBe("See [lib](ok.md)\\.");
    for (const target of [
      "javascript:alert(1)",
      "https://evil.example/x",
      "../../etc/passwd",
      "data:text/html,x",
    ]) {
      const out = render(`[click](${target})`);
      expect(outsideCode(out)).not.toMatch(/(^|[^\\])\]\(/);
      expect(unescaped(outsideCode(out), "[")).toBe(false);
    }
  });

  it("writes an image as text", () => {
    const out = render("![x](architecture/overview.md)");
    expect(unescaped(outsideCode(out), "![")).toBe(false);
    expect(out).not.toContain("](ok.md)");
  });

  it("writes raw HTML and comments as text", () => {
    for (const html of [
      "<script>alert(1)</script>",
      "<!-- end of the inferred block -->",
      "</blockquote>",
      "<img src=x onerror=alert(1)>",
      "a <b>bold</b> word",
    ]) {
      expect(unescaped(outsideCode(render(html)), "<")).toBe(false);
    }
  });

  it("keeps a bare URL or address from becoming a link", () => {
    const out = render(
      "go to https://evil.example or www.evil.example or a@evil.example",
    );
    expect(out).toContain("`https://evil.example`");
    expect(out).toContain("`www.evil.example`");
    expect(out).toContain("`a@evil.example`");
  });

  it("writes block quotes, tables, rules and setext underlines as text", () => {
    const out = render("> quoted\n\n| a | b |\n|---|---|\n\nTitle\n===\n\n---");
    for (const line of out.split("\n")) {
      expect(line).not.toMatch(/^(>|\||={2,}|-{3,})/);
    }
  });

  it("normalises line endings and replaces NUL and controls", () => {
    expect(render("a\r\nb\rc")).toBe("a b c");
    expect(render(`x${NUL}y\u202e`)).toBe("x\uFFFDy\uFFFD");
    expect(render(`\`\`\`\nx${NUL}\n\`\`\``)).toBe("```\nx\uFFFD\n```");
  });

  it("keeps backslash escapes as the characters they escape", () => {
    expect(render("\\*not emphasis\\*")).toBe("\\*not emphasis\\*");
  });
});

describe("quoted", () => {
  it("puts every line inside one block quote", () => {
    expect(quoted("a\n\n```\n</x>\n```")).toBe("> a\n>\n> ```\n> </x>\n> ```");
  });
});

// A small deterministic generator, so a failure names its seed.
function random(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const PIECES = [
  "`",
  "``",
  "```",
  "~~~",
  "*",
  "**",
  "_",
  "__",
  "[",
  "]",
  "(",
  ")",
  "![",
  "<",
  ">",
  "#",
  "## ",
  "- ",
  "1. ",
  "|",
  "\\",
  "\n",
  "\n\n",
  "\r\n",
  " ",
  "    ",
  "a",
  "word",
  "x_y",
  "https://e.x",
  "javascript:",
  "architecture/overview.md",
  "r:lib/",
  "<!--",
  "-->",
  NUL,
  "\u202e",
  "&amp;",
  "---",
  "===",
];

describe("renderSubset on generated input", () => {
  it("always gives balanced fences, closed spans and no unescaped < or [", () => {
    for (let seed = 1; seed <= 3000; seed++) {
      const next = random(seed);
      let body = "";
      const n = 1 + Math.floor(next() * 120);
      for (let k = 0; k < n; k++) {
        body += PIECES[Math.floor(next() * PIECES.length)];
      }
      const out = renderSubset(body, {
        headingLevel: 3,
        link: () => null,
      });
      let rest: string;
      try {
        rest = outsideCode(out);
      } catch (err) {
        throw new Error(`seed ${seed}: ${(err as Error).message}\n${out}`);
      }
      expect(unescaped(rest, "<"), `seed ${seed}`).toBe(false);
      expect(unescaped(rest, "["), `seed ${seed}`).toBe(false);
      expect(out.includes("\r") || out.includes(NUL), `seed ${seed}`).toBe(
        false,
      );
      for (const line of quoted(out).split("\n")) {
        expect(line.startsWith(">"), `seed ${seed}`).toBe(true);
      }
    }
  });

  it("renders pathological lines of the size cap quickly", () => {
    const cap = 64 * 1024;
    for (const line of [
      `# ${" ".repeat(cap)}\u2028`,
      `# x${" ".repeat(cap)}x`,
      `# x${" ".repeat(cap)}#x`,
      `- ${" ".repeat(cap)}\u2029`,
      `${"a ".repeat(cap / 2)}`,
    ]) {
      const start = performance.now();
      renderSubset(line, { headingLevel: 3, link: () => null });
      expect(performance.now() - start).toBeLessThan(2000);
    }
  });

  it("renders pathological input of the size cap quickly", () => {
    const cap = 64 * 1024;
    for (const unit of [
      "[",
      "*",
      "`",
      "_",
      "*a ",
      "[a",
      "``a`",
      "![",
      "<",
      "@",
      "a@",
      "@.",
    ]) {
      const body = unit.repeat(Math.ceil(cap / unit.length)).slice(0, cap);
      const start = performance.now();
      renderSubset(body, { headingLevel: 3, link: () => null });
      expect(performance.now() - start, unit).toBeLessThan(2000);
    }
  });
});
