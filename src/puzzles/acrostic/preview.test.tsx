import { readdirSync } from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { deriveMessage, RULE_LABELS } from "./derive";
import { Preview } from "./preview";
import type { Content } from "./schema";

const dir = path.join(process.cwd(), "content/acrostic");
const puzzles = await Promise.all(
  readdirSync(dir).map(async (file) => {
    const { content } = (await import(path.join(dir, file))) as { content: Content };
    return { file, rule: content.rule, lines: content.lines };
  }),
);

describe("the acrostic preview", () => {
  it.each(puzzles)("marks no letter and does not spell the message of $file", ({ rule, lines }) => {
    const markup = renderToStaticMarkup(<Preview payload={{ ruleLabel: RULE_LABELS[rule], lines }} />);
    expect(markup).not.toContain("<tspan");
    const drawn = [...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(([, text]) => text);
    expect(drawn.length).toBeGreaterThan(0);
    expect(drawn.length).toBeLessThanOrEqual(Math.ceil(lines.length / 2));
    expect(deriveMessage(rule, drawn)).not.toContain(deriveMessage(rule, lines));
  });
});
