import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";

import { goPath } from "../../src/config/go-tags";

/**
 * Fetches every sitemap page, reads its og:image tags and fetches the card, failing past the limits: under 300 KB, 1200x630, png or jpeg, with alt text.
 * Then, for one puzzle of each type and the trail's landing, the `/go` address Share sends out must carry the same card and title.
 * `tsx scripts/dev/check-og-cards.mts <baseUrl> [saveDir]`; set `VERCEL_DEPLOYMENT` to read a protected preview through `vercel curl`.
 */
const [base = "http://localhost:3000", saveDir] = process.argv.slice(2);
const deployment = process.env.VERCEL_DEPLOYMENT;
const LIMIT = 300 * 1024;
const CRAWLER = "Mozilla/5.0 (compatible; Bluesky Cardyb/1.1)";
if (saveDir) mkdirSync(saveDir, { recursive: true });

function get(url: string) {
  const { pathname, search } = new URL(url);
  if (!deployment) return fetch(`${base}${pathname}${search}`, { headers: { "User-Agent": CRAWLER } }).then(async (r) => ({ status: r.status, type: r.headers.get("content-type") ?? "", body: Buffer.from(await r.arrayBuffer()) }));
  const out = execFileSync("vercel", ["curl", "--yes", "--deployment", deployment, `${pathname}${search}`, "--", "-s", "-A", CRAWLER, "-D", "-", "-o", "-"], { maxBuffer: 64 * 1024 * 1024 });
  const split = out.indexOf("\r\n\r\n");
  const head = out.subarray(0, split).toString();
  return Promise.resolve({
    status: Number(/^HTTP\/\S+ (\d+)/m.exec(head)?.[1]),
    type: /^content-type: ([^\r\n;]+)/im.exec(head)?.[1] ?? "",
    body: out.subarray(split + 4),
  });
}

const meta = (html: string, property: string) => new RegExp(`<meta property="${property}" content="([^"]*)"`).exec(html)?.[1];
const sitemap = (await get(`${base}/sitemap.xml`)).body.toString();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const failures: string[] = [];
const sizes: number[] = [];
const seen = new Map<string, string>();

async function check(page: string) {
  const html = (await get(`${base}${page}`)).body.toString();
  const url = meta(html, "og:image");
  const alt = meta(html, "og:image:alt");
  if (!url) return failures.push(`${page}: no og:image`);
  if (!alt) failures.push(`${page}: no og:image:alt`);
  if (meta(html, "og:image:width") !== "1200" || meta(html, "og:image:height") !== "630") failures.push(`${page}: og:image size tags`);
  if (!/^https:\/\//.test(url) && !deployment && !base.startsWith("http://localhost")) failures.push(`${page}: image URL not https`);
  const image = await get(url);
  const width = image.body.readUInt32BE(16);
  const height = image.body.readUInt32BE(20);
  sizes.push(image.body.length);
  if (image.status !== 200) failures.push(`${page}: image ${image.status}`);
  if (!/^image\/(png|jpeg)$/.test(image.type)) failures.push(`${page}: type ${image.type}`);
  if (image.body.length > LIMIT) failures.push(`${page}: ${image.body.length} bytes`);
  if (width !== 1200 || height !== 630) failures.push(`${page}: ${width}x${height}`);
  const path = new URL(url).pathname;
  if (saveDir && !seen.has(path)) writeFileSync(`${saveDir}/${page.replace(/\W+/g, "_")}.png`, image.body);
  seen.set(path, page);
  console.log(`${page} ${image.status} ${image.type} ${width}x${height} ${image.body.length}B`);
}

/** A crawler runs no script, so the address shared has to name the same card as the page it leads to. */
async function checkShared(link: string, page: string) {
  const [shared, own] = await Promise.all([link, page].map(async (path) => (await get(`${base}${path}`)).body.toString()));
  const image = (html: string) => new URL(meta(html, "og:image") ?? "http://none").pathname;
  if (image(shared) !== image(own)) failures.push(`${link}: card ${image(shared)}, the page's is ${image(own)}`);
  if (meta(shared, "og:title") !== meta(own, "og:title")) failures.push(`${link}: title ${meta(shared, "og:title")}`);
  if (shared.indexOf('<meta property="og:image"') > shared.indexOf("</head>")) failures.push(`${link}: og:image is outside <head>`);
  console.log(`${link} -> ${image(shared)}`);
}

const queue = ["/", ...pages];
await Promise.all(Array.from({ length: 4 }, async () => { for (let p = queue.shift(); p; p = queue.shift()) await check(p); }));
const puzzlePages = pages.filter((page) => page.split("/").length === 4 && page.startsWith("/puzzles/"));
const onePerType = [...Map.groupBy(puzzlePages, (page) => page.split("/")[2]).values()].map(([page]) => page);
for (const page of onePerType) await checkShared(goPath("share-solve", page), page);
await checkShared(goPath("bsky-trail", "/snowed-in"), "/snowed-in");
console.log(`pages ${pages.length + 1}, distinct images ${seen.size}, max ${Math.max(...sizes)}B, total ${sizes.reduce((a, b) => a + b, 0)}B`);
if (failures.length) { console.error(failures.join("\n")); process.exit(1); }
console.log("CARDS OK");
