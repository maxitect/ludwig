import { describe, expect, it } from "vitest";
import {
  asSavedCopy,
  guestMarker,
  isCacheablePublicPath,
  isGuestResponseBody,
  isSolvePath,
  pictureUrls,
  withoutNotice,
} from "./offline-cache";

describe("isCacheablePublicPath", () => {
  it.each([
    "/",
    "/puzzles",
    "/puzzles/",
    "/puzzles/crossword",
    "/reverse-chess",
    "/gears",
    "/this-week",
  ])("caches %s", (path) => {
    expect(isCacheablePublicPath(path)).toBe(true);
  });

  it.each([
    "/casebook",
    "/casebook/anything",
    "/settings",
    "/settings/profile",
    "/api/auth/get-session",
    "/puzzles/crossword/some-slug",
    "/sign-in",
    "/offline",
    "/serwist/sw.js",
    "/gears/extra",
  ])("never caches %s", (path) => {
    expect(isCacheablePublicPath(path)).toBe(false);
  });
});

describe("isGuestResponseBody", () => {
  it("accepts a body carrying the rendered guest menu", () => {
    expect(isGuestResponseBody(`${guestMarker} class="flex">Sign in</div>`)).toBe(
      true,
    );
  });

  it("rejects a body without it", () => {
    expect(isGuestResponseBody("<div>Account</div>")).toBe(false);
  });

  it.each([
    "<span>data-guest-menu</span>",
    "<span>&lt;div data-guest-menu=&quot;&quot;&gt;</span>",
    String.raw`"name":"\u003cdiv data-guest-menu=\"\"\u003e"`,
  ])("rejects a display name that imitates it: %s", (body) => {
    expect(isGuestResponseBody(body)).toBe(false);
  });
});

describe("isSolvePath", () => {
  it.each(["/puzzles/crossword/some-slug", "/puzzles/gears/a-b"])("is %s", (path) => {
    expect(isSolvePath(path)).toBe(true);
  });

  it.each(["/puzzles", "/puzzles/crossword", "/puzzles/a/b/c", "/casebook/a/b", "/settings"])(
    "is not %s",
    (path) => {
      expect(isSolvePath(path)).toBe(false);
    },
  );
});

describe("asSavedCopy", () => {
  it("marks the document once and leaves it a guest page", () => {
    const body = asSavedCopy(`<!DOCTYPE html><html lang="en"><p>&lt;html</p>${guestMarker}></div></html>`);
    expect(body).toContain('<!DOCTYPE html><html data-saved-copy lang="en"><p>');
    expect(isGuestResponseBody(body)).toBe(true);
  });
});

describe("pictureUrls", () => {
  it("lists each picture once, from markup and from styles", () => {
    const body =
      '<link href="/spot-difference/room/original.webp"/><div style="mask-image:url(/spot-difference/room/altered.webp)"></div>' +
      '<i data-pictures="/scene-difference/room-12/left-ink-altered.webp /spot-difference/room/original.webp"></i>';
    expect(pictureUrls(body)).toEqual([
      "/spot-difference/room/original.webp",
      "/spot-difference/room/altered.webp",
      "/scene-difference/room-12/left-ink-altered.webp",
    ]);
  });

  it("takes no page path for a picture", () => {
    expect(pictureUrls('<a href="/puzzles/spot-difference/room">')).toEqual([]);
  });
});

describe("withoutNotice", () => {
  it("hides the cookie notice a copy's older scripts would draw", () => {
    expect(withoutNotice("<html><head><title>x</title></head><body></body></html>")).toContain(
      '<style>[data-testid="consent-banner"]{display:none!important}</style></head>',
    );
  });
});
