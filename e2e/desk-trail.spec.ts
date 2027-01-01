import { expect, type Locator, type Page, test } from "@playwright/test";
import { currentAirDate, isCardWindowOver, stepReleaseDate } from "../src/config/trail";
import { londonDate } from "../src/utils/london-time";
import { signUp, uniqueEmail } from "./helpers/auth";

/** The trail's steps as the content files set them, by position. */
const STEPS = [
  { slug: "the-guest-register", title: "The Guest Register" },
  { slug: "the-note-under-the-door", title: "The Note Under the Door" },
  { slug: "room-12-3d", title: "Room 12" },
  { slug: "the-hall-clock", title: "The Hall Clock" },
  { slug: "the-lounge-game", title: "The Lounge Game" },
  { slug: "the-night-rota", title: "The Night Rota" },
  { slug: "the-accusation", title: "The Accusation" },
];

/** Words from the facts, the summing-up and the closing that only the case file and the accusation may send. */
const SECRETS = [
  "Ines Bell went on leave",
  "come at eleven",
  "The window was frozen shut",
  "The lift runs off the hall clock",
  "Thorne and the Colonel gave",
  "Mrs Pym reshuffled",
  "Seven years ago Josiah Marrable",
  "You named Dr Nell Maddox",
];

/** Reads the air date as the server does, so run it with the server's `TRAIL_AIR_DATE`. */
const today = () => londonDate(new Date());
const cardShows = () => !isCardWindowOver(today(), currentAirDate());

test("the signed-in Desk sends the trail's file its counts and nothing else of the trail", async ({ page }) => {
  await signUp(page, uniqueEmail("desk-trail-payload"));
  const html = await (await page.request.get("/")).text();
  const rsc = await (await page.request.get("/", { headers: { RSC: "1" } })).text();
  const unreleased = STEPS.filter((_, index) => stepReleaseDate(index + 1) > today());
  for (const [name, body] of [
    ["html", html],
    ["rsc", rsc],
  ] as const) {
    for (const secret of SECRETS) expect(body, `${name}: ${secret}`).not.toContain(secret);
    for (const { slug, title } of unreleased) {
      expect(body, `${name}: ${slug}`).not.toContain(slug);
      expect(body, `${name}: ${title}`).not.toContain(title);
    }
  }
  if (cardShows()) {
    expect(rsc).toMatch(/"trail":\{"released":\d,"solved":\d,"closed":(true|false),"firstClue":"\d+ [A-Z][a-z]+"\}/);
    await expect(page.getByRole("link", { name: /^The Snowed-In Case, / }).first()).toBeAttached();
  } else {
    expect(rsc).toContain('"trail":null');
  }
});

const deskHero = (page: Page) => page.locator("main [data-desk-scene]");
const boardHero = (page: Page) => page.locator("main [data-board-scene]");

/** Where `key` is on screen, from the scene's published anchors, once it is published. */
async function anchor(scene: Locator, key: string) {
  const pattern = new RegExp(`(?:^| )${key}:([\\d.]+),([\\d.]+)`);
  await expect(scene).toHaveAttribute("data-anchors", pattern, { timeout: 15_000 });
  const match = pattern.exec((await scene.getAttribute("data-anchors")) ?? "")!;
  const box = (await scene.boundingBox())!;
  return { x: box.x + Number(match[1]) * box.width, y: box.y + Number(match[2]) * box.height };
}

/** The scene interactions wait for WebGL to draw, so they are @visual: local only, never in CI. */
test.describe("the Snowed-In Case's file on the Desk", { tag: "@visual" }, () => {
  test.skip(() => !cardShows(), "the trail's card window is over (TRAIL_AIR_DATE)");
  test.slow();

  test("pressing it on the desk opens the case file", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones have the drawing board");
    await page.setViewportSize({ width: 1280, height: 800 });
    await signUp(page, uniqueEmail("desk-trail-press"));
    await page.goto("/");
    await expect(deskHero(page)).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
    const { x, y } = await anchor(deskHero(page), "trail");
    await page.mouse.click(x, y);
    await page.waitForURL("**/snowed-in");
  });

  test("Enter on its link in the hero's list opens the case file", async ({ page, isMobile }) => {
    test.skip(isMobile, "phones have the drawing board");
    await page.setViewportSize({ width: 1280, height: 800 });
    await signUp(page, uniqueEmail("desk-trail-keys"));
    await page.goto("/");
    await expect(deskHero(page)).toHaveAttribute("data-desk-scene", "webgl", { timeout: 45_000 });
    const link = page.getByRole("navigation", { name: "Also on the desk" }).getByRole("link", { name: /^The Snowed-In Case, / });
    await link.focus();
    await expect(link).toBeFocused();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/snowed-in");
  });

  test("tapping it at the easel's foot opens the case file", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the drawing board is the phone Desk");
    await signUp(page, uniqueEmail("desk-trail-tap"));
    await page.goto("/");
    await expect(boardHero(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
    await boardHero(page).evaluate((node) => {
      const header = document.querySelector("header")?.getBoundingClientRect().height ?? 0;
      window.scrollTo(0, node.getBoundingClientRect().top + window.scrollY - header);
    });
    const { x, y } = await anchor(boardHero(page), "trail");
    await page.touchscreen.tap(x, y);
    await page.waitForURL("**/snowed-in");
  });

  test("Enter on its link under the board opens the case file", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the drawing board is the phone Desk");
    await signUp(page, uniqueEmail("desk-trail-board-keys"));
    await page.goto("/");
    await expect(boardHero(page)).toHaveAttribute("data-board-scene", "webgl", { timeout: 45_000 });
    const link = page.getByRole("navigation", { name: "At the easel's foot" }).getByRole("link");
    await link.focus();
    await page.keyboard.press("Enter");
    await page.waitForURL("**/snowed-in");
  });
});
