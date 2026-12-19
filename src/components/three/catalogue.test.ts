import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { CATALOGUE } from "./catalogue";

const files = readdirSync("src", { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
  .map((file) => ({ file, text: readFileSync(path.join("src", file), "utf8") }));

/** SVG elements that share a name with a three.js class: in these files they are drawn into SVG markup, not the scene. */
const SVG = new Set(["Path", "Line"]);

/** A lowercase JSX tag is a three.js element when three.js has a class of that name capitalised (`<mesh>` is `Mesh`). */
const threeTags = (text: string) =>
  [...text.matchAll(/<([a-z][A-Za-z0-9]*)[\s/>]/g)]
    .map(([, tag]) => tag[0].toUpperCase() + tag.slice(1))
    .filter((name) => !SVG.has(name) && typeof (THREE as Record<string, unknown>)[name] === "function");

describe("scene catalogue", () => {
  it("never registers the whole three.js namespace, which keeps all of three.js in the scene's chunk", () => {
    for (const { file, text } of files) {
      expect(text, file).not.toMatch(/import\s*\{[^}]*\bCanvas\b[^}]*\}\s*from\s*"@react-three\/fiber"/);
      expect(text, file).not.toMatch(/import \* as \w+ from "three"/);
    }
  });

  it("holds every three.js element a scene writes as JSX", () => {
    const sceneFiles = files.filter(({ text }) => /from "(three|@react-three\/fiber|@\/components\/three\/[^"]+)"/.test(text));
    const used = new Set(sceneFiles.flatMap(({ text }) => threeTags(text)));
    expect(used.size).toBeGreaterThan(5);
    expect([...used].filter((name) => !(name in CATALOGUE))).toEqual([]);
  });
});
