import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BROWSER_STORAGE, STORAGE_READERS } from "./browser-storage";

const root = path.resolve(__dirname, "../..");
const STORAGE_API =
  /localStorage|sessionStorage|document\.cookie|cookieStore|\bcookies\(\)|\bcaches\.|\.cookies\.set|Set-Cookie/;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [full] : [];
  });
}

const code = (file: string) =>
  readFileSync(file, "utf8")
    .split("\n")
    .filter((line) => !/^\s*(\/\/|\/?\*)/.test(line))
    .join("\n");

describe("browser storage list", () => {
  const listed = new Set(BROWSER_STORAGE.flatMap(({ sources }) => sources));
  const known = new Set([...listed, ...STORAGE_READERS]);

  it("covers every source file that touches a cookie or browser storage API", () => {
    const touching = sourceFiles(path.join(root, "src"))
      .filter((file) => !file.endsWith("config/browser-storage.ts") && STORAGE_API.test(code(file)))
      .map((file) => path.relative(root, file));
    expect(touching.filter((file) => !known.has(file))).toEqual([]);
  });

  it("lists every key a listed file writes, not just the file", () => {
    const WRITE =
      /(?:localStorage|sessionStorage)\.setItem\(\s*([^,]+?)\s*,|document\.cookie\s*=\s*`\$\{(\w+)\}/g;
    const unlisted = [...listed].flatMap((file) =>
      [...code(path.join(root, file)).matchAll(WRITE)]
        .map((match) => (match[1] ?? match[2]).trim())
        .filter(
          (key) =>
            !BROWSER_STORAGE.some(
              (item) => item.sources.includes(file) && item.keys.includes(key),
            ),
        )
        .map((key) => `${file}: ${key}`),
    );
    expect(unlisted).toEqual([]);
  });

  it("only lists keys that are still in their source", () => {
    for (const item of BROWSER_STORAGE) {
      const found = item.sources.some((file) =>
        readFileSync(path.join(root, file), "utf8").includes(item.match),
      );
      expect(found, `${item.name} (${item.match})`).toBe(true);
    }
  });

  it("names a cookie by its production name", () => {
    const cookies = BROWSER_STORAGE.filter(({ store }) => store === "cookie");
    expect(cookies.map(({ name }) => name)).toEqual(
      expect.arrayContaining(["ludwig_consent", "ludwig_vid"]),
    );
  });
});
