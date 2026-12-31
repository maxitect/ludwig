import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";

/**
 * Decides which suites a change needs, from the files changed since `base`. CI and `pnpm ticket:gates`
 * both read it. `full` (a manual CI run) or a change to CI or dependencies runs every suite in full.
 * Prints `key=value` lines and appends them to $GITHUB_OUTPUT when it is set.
 */

const [base, mode] = process.argv.slice(2);
if (!base) throw new Error("usage: node scripts/ci-changes.mts <base-ref> [full]");

const files = execFileSync("git", ["diff", "--name-only", base, "HEAD"], { encoding: "utf8" })
  .split("\n")
  .filter(Boolean);

const ignored = [/^docs\//, /\.md$/, /^\.claude\//, /^scripts\/dev\//];
const everything = [
  /^\.github\/workflows\/ci\.yml$/,
  /^scripts\/ci-changes\.mts$/,
  /^package\.json$/,
  /^pnpm-(lock|workspace)\.yaml$/,
];
const vitestPaths = [/^(src|scripts|content|drizzle)\//, /^vitest\.config\.ts$/];
const dbPaths = [/^drizzle\//, /^src\/db\//];
const verifyPaths = [
  /^(src\/puzzles|content|drizzle)\//,
  /^scripts\/(verify-puzzles|content-files|seed)/,
];
const e2ePaths = [
  /^(src|content|drizzle|public|e2e)\//,
  /^scripts\/(seed|content-files)/,
  /^(next|playwright)\.config\.ts$/,
  /^postcss\.config\.mjs$/,
  /^tsconfig\.json$/,
];
/** Files every new puzzle type adds an entry to, which say nothing about which pages changed. */
const registration = [
  /^src\/puzzles\/(registry|solvers|previews|sample-payloads|attempt-schemas|generators)\.tsx?$/,
  /^src\/puzzles\/__snapshots__\//,
  /^src\/db\/(schema\/index|relations)\.ts$/,
  /^content\/lookups\.ts$/,
  /^drizzle\//,
];

const relevant = files.filter((file) => !ignored.some((p) => p.test(file)));
const matching = (paths: RegExp[]) =>
  relevant.filter((file) => paths.some((p) => p.test(file)));
const full = mode === "full" || matching(everything).length > 0;
const appFiles = matching(e2ePaths).filter((file) => !/\.test\.tsx?$/.test(file));

const types = readdirSync("src/puzzles", { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
  .map((entry) => entry.name);
const specs = readdirSync("e2e").filter((name) => name.endsWith(".spec.ts"));
const camel = (type: string) => type.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());

/** The puzzle types a spec exercises: its file name prefix, or every type its source names. A trail spec plays each step's type, so it gets both. */
function typesOf(spec: string) {
  const prefix = types
    .filter((type) => spec.startsWith(`${type}.`) || spec.startsWith(`${type}-`))
    .sort((a, b) => b.length - a.length)[0];
  if (prefix && !spec.includes("trail")) return [prefix];
  const text = readFileSync(`e2e/${spec}`, "utf8");
  return types.filter(
    (type) => type === prefix || new RegExp(`(?<![a-zA-Z-])(${type}|${camel(type)})(?![a-z-])`).test(text),
  );
}

const imports = (file: string, helper: string) =>
  new RegExp(`/${helper}(\\.ts)?"`).test(readFileSync(`e2e/${file}`, "utf8"));

/** The specs that import a helper, directly or through another helper. */
function importersOf(helper: string) {
  const reached = new Set([helper]);
  for (const name of reached) {
    for (const file of readdirSync("e2e/helpers")) if (imports(`helpers/${file}`, name)) reached.add(file.replace(/\.ts$/, ""));
  }
  return specs.filter((spec) => [...reached].some((name) => imports(spec, `helpers/${name}`)));
}

/**
 * Shared code that only some pages use: a change there picks the specs that visit them, not every spec.
 * A file belongs here only while nothing outside those pages imports it, and one that two areas use is in both.
 */
const areas: { guard: RegExp[]; picks: (spec: string) => boolean; types?: string[] }[] = [
  {
    guard: [
      /^src\/app\/\(app\)\/admin\//,
      /^src\/components\/admin\//,
      // `admin-feedback` is left out: the feedback action imports it, so it reaches every solve page.
      /^src\/lib\/data\/admin(?!-feedback)(-[a-z]+)*\.ts$/,
      /^src\/utils\/admin-[a-z-]+\.ts$/,
      // The admin charts are drawn with the casebook's.
      /^src\/components\/casebook\/(chart-model|chart-parts|stat-tiles)\.tsx?$/,
      /^src\/config\/casebook\.ts$/,
    ],
    picks: (spec) => /^(admin-|feedback)/.test(spec),
  },
  {
    // The desk, the casebook and the 3D they are drawn with, on `/`, `/desk`, `/casebook`, the dev pages and scene-difference.
    // `desk/scene-warning` is left out: the account menu imports it, so it reaches every page.
    guard: [
      /^src\/components\/(casebook|three)\//,
      /^src\/components\/desk\/(?!scene-warning)/,
      /^src\/app\/\(marketing\)\/\(desk\)\//,
      /^src\/app\/\(marketing\)\/_components\/(desk|casebook-stage)\.tsx$/,
      /^src\/app\/dev\//,
      /^src\/config\/(casebook\.ts|scene-poster\.ts|wood\.ts|(book|jam)-still\.json)$/,
      /^src\/utils\/image-bitmap\.ts$/,
      /^public\/(desk|textures)\//,
    ],
    picks: (spec) =>
      /^(a11y|casebook|desk|flow-|landing|offline|preview-raster|privacy-account|scene-difference|smoke)/.test(spec) ||
      /["'`]\/["'`]|["'`]\/(desk|casebook|dev)\b/.test(readFileSync(`e2e/${spec}`, "utf8")),
    types: ["scene-difference"],
  },
  {
    guard: [/^src\/app\/serwist\//, /^src\/app\/sw\.ts$/],
    picks: (spec) => spec.startsWith("offline"),
  },
];

function selectSpecs() {
  const changes = appFiles.filter((file) => !registration.some((p) => p.test(file)));
  const affected = new Set<string>();
  const picked = new Set<string>();
  const shared: string[] = [];
  for (const file of changes) {
    const type = /^(?:src\/puzzles|content|public)\/([^/]+)\//.exec(file)?.[1];
    const spec = /^e2e\/([^/]+\.spec\.ts)$/.exec(file)?.[1];
    const helper = /^e2e\/helpers\/([^/]+)\.ts$/.exec(file)?.[1];
    if (type && types.includes(type)) affected.add(type);
    else if (spec) picked.add(spec);
    else if (helper) {
      const importers = importersOf(helper);
      if (!importers.length) shared.push(file);
      for (const s of importers) picked.add(s);
    } else {
      const matched = areas.filter(({ guard }) => guard.some((p) => p.test(file)));
      if (!matched.length) shared.push(file);
      for (const area of matched) {
        for (const s of specs) if (area.picks(s)) picked.add(s);
        for (const t of area.types ?? []) affected.add(t);
      }
    }
  }
  if (full || shared.length) {
    console.log(`e2e runs every spec: ${full ? "full run" : shared.slice(0, 5).join(", ")}`);
    return specs;
  }
  return specs.filter((spec) => {
    const exercised = typesOf(spec);
    return picked.has(spec) || exercised.length === 0 || exercised.some((t) => affected.has(t));
  });
}

const e2e = full || appFiles.length > 0;
const selected = e2e ? selectSpecs() : [];
const shards = selected.length ? Math.min(2, Math.ceil(selected.length / 10)) : 2;
/** A narrowed Vitest run is well under a minute a shard, and each job bills a whole one. */
const unitShards = full ? [1, 2, 3] : [1];
/**
 * Specs that need the trail or the second case released: the shards skip them, and the `trail` target runs them
 * on its own build seeded with past dates. That is one more build, so it runs only for a change to the trail (its
 * files, the accusation type, the epilogue or a step's content file) or to the second case (the jam's specs, rules,
 * words, motion and drawn drawers, its config, the Desk's content or a content file dated by it), and on a manual run.
 */
const trailSpecs = specs.filter((spec) =>
  ["trail.spec.ts", "accusation-trail-playthrough.spec.ts", "accusation-trail-finale.spec.ts", "epilogue-revisit.spec.ts", "trail-back-link.spec.ts", "trail-landing.spec.ts", "scene-difference-room-12-trail.spec.ts"].includes(spec) || /^desk-jam.*\.spec\.ts$/.test(spec),
);
const trailChanged = appFiles.some(
  (file) =>
    /trail|snowed-in|accusation|epilogue|second-case|desk-(jam|fastening|locks|drawers)|jam-(motion|still)|torn-label|desk-scene\/drawer|^content\/desk\.ts$/.test(file) ||
    (file.startsWith("content/") && existsSync(file) && /stepPublishedAt|secondCasePublishedAt/.test(readFileSync(file, "utf8"))),
);
const trailSelected = e2e && (mode === "full" || trailChanged) ? trailSpecs : [];
const matrix = [
  ...Array.from({ length: shards }, (_, index) => `${index + 1}/${shards}`),
  ...(trailSelected.length ? ["trail"] : []),
];

/** What the Desk's scene specs guard: they wait for the scene to draw, so they never run in CI (T222). */
const deskScene = [
  /^src\/components\/(desk\/desk-scene|three)\//,
  /^src\/app\/\(marketing\)\/_components\/desk\.tsx$/,
  /^public\/textures\//,
  /^src\/app\/globals\.css$/,
];

/** The @visual specs run only locally (`pnpm test:e2e:visual`, and the ticket gate); a change to what they guard picks them. */
const visualGuards: [spec: string, guard: RegExp[]][] = [
  [
    "landing-walls.spec.ts",
    [
      /^src\/app\/\(marketing\)\//,
      /^src\/components\/(brand|shell|trail)\//,
      /^src\/components\/ui\/button\.tsx$/,
      /^src\/puzzles\/_shared\/chess-board\//,
      /^src\/app\/(globals\.css|layout\.tsx)$/,
    ],
  ],
  [
    "desktop-layout.spec.ts",
    [
      /^src\/components\/(puzzle|shell|brand|ui)\//,
      /^src\/puzzles\/_shared\//,
      /^src\/app\/\(app\)\//,
      /^src\/app\/(globals\.css|layout\.tsx)$/,
    ],
  ],
  ["desk-scene.spec.ts", deskScene],
  ["a11y.spec.ts", deskScene],
  [
    "desk-drawers.spec.ts",
    [
      /^src\/components\/(desk|three)\//,
      /^src\/lib\/data\/desk(-drawers)?\.ts$/,
      /^src\/app\/\(marketing\)\/_components\/desk\.tsx$/,
      /^content\/desk\.ts$/,
    ],
  ],
  [
    "desk-board.spec.ts",
    [
      /^src\/components\/(desk|three)\//,
      /^src\/app\/\(marketing\)\/_components\/desk\.tsx$/,
      /^public\/textures\//,
      /^src\/app\/globals\.css$/,
    ],
  ],
  [
    "desk-board-arrows.spec.ts",
    [
      /^src\/components\/(desk|three)\//,
      /^src\/components\/ui\/button\.tsx$/,
      /^src\/app\/\(marketing\)\/_components\/desk\.tsx$/,
      /^src\/app\/globals\.css$/,
    ],
  ],
  [
    "desk-board-chest.spec.ts",
    [
      /^src\/components\/(desk|three)\//,
      /^src\/lib\/data\/desk(-drawers)?\.ts$/,
      /^src\/app\/\(marketing\)\/_components\/desk\.tsx$/,
      /^content\/desk\.ts$/,
      /^public\/textures\//,
      /^src\/app\/globals\.css$/,
    ],
  ],
  [
    "desk-view-switch.spec.ts",
    [
      ...deskScene,
      /^src\/app\/\(marketing\)\/\(desk\)\//,
      /^src\/components\/(desk|casebook)\//,
    ],
  ],
  [
    "scene-difference-live.spec.ts",
    [
      /^src\/puzzles\/scene-difference\//,
      /^src\/lib\/(actions|data)\/scene-difference\.ts$/,
      /^src\/components\/(three|desk\/desk-scene\/(context-guard|lazy-scene)\.tsx)/,
      /^content\/scene-difference\//,
      /^public\/(scene-difference|textures)\//,
    ],
  ],
  [
    "casebook-spike.spec.ts",
    [/^src\/app\/dev\/kitchen-sink\/three-spike\/(casebook-|paint-page)/, /^src\/components\/(three|casebook)\//],
  ],
  ["casebook-stage.spec.ts", [...deskScene, /^src\/app\/\(marketing\)\/\(desk\)\//, /^src\/components\/casebook\/(book-stage|stage-frame)/]],
  [
    "casebook-book.spec.ts",
    [
      ...deskScene,
      /^src\/app\/\(marketing\)\/\(desk\)\//,
      /^src\/app\/\(marketing\)\/_components\/casebook-stage\.tsx$/,
      /^src\/components\/casebook\//,
      /^src\/config\/casebook\.ts$/,
    ],
  ],
  [
    "casebook-pick-up.spec.ts",
    [
      ...deskScene,
      /^src\/app\/\(marketing\)\/\(desk\)\//,
      /^src\/app\/\(marketing\)\/_components\/casebook-stage\.tsx$/,
      /^src\/components\/casebook\//,
      /^src\/components\/shell\//,
    ],
  ],
];
const visualSpecs = visualGuards
  .filter(([spec, guard]) =>
    files.some((file) => file === `e2e/${spec}` || guard.some((p) => p.test(file))),
  )
  .map(([spec]) => `e2e/${spec}`);

const outputs = {
  visual_specs: visualSpecs.join(" "),
  validate: full || relevant.length > 0,
  vitest: full || matching(vitestPaths).length > 0,
  vitest_full: full,
  unit_matrix: JSON.stringify(unitShards),
  db_full: full || matching(dbPaths).length > 0,
  verify: full || matching(verifyPaths).length > 0,
  e2e,
  e2e_specs: selected.map((spec) => `e2e/${spec}`).join(" "),
  e2e_trail_specs: trailSelected.map((spec) => `e2e/${spec}`).join(" "),
  e2e_matrix: JSON.stringify(matrix),
};

const lines = Object.entries(outputs).map(([key, value]) => `${key}=${value}`);
console.log(`changed files: ${files.length}, outside docs and tooling: ${relevant.length}`);
console.log(lines.join("\n"));
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${lines.join("\n")}\n`);
