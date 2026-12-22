import { describe, expect, it } from "vitest";
import { installSteps } from "./install-platform";

const iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const macintosh = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const blink = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko)";

const cases: [name: string, userAgent: string, touchPoints: number, expected: "ios" | "mac" | null][] = [
  ["iPhone Safari", `${iphone} Version/17.5 Mobile/15E148 Safari/604.1`, 5, "ios"],
  ["iPad Safari asking for the desktop site", `${macintosh} Version/17.5 Safari/605.1.15`, 5, "ios"],
  ["Chrome on iOS", `${iphone} CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1`, 5, "ios"],
  ["Chrome on an iPad asking for the desktop site", `${macintosh} CriOS/126 Version/11.1.1 Safari/605.1.15`, 5, "ios"],
  ["Edge on iOS, which does not document it", `${iphone} Version/17.0 EdgiOS/126.2592.56 Mobile/15E148 Safari/604.1`, 5, null],
  ["Firefox on iOS", `${iphone} FxiOS/127.0 Mobile/15E148 Safari/605.1.15`, 5, "ios"],
  [
    "Chrome on iOS before 16.4",
    "Mozilla/5.0 (iPhone; CPU iPhone OS 16_3 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/110.0 Mobile/15E148 Safari/604.1",
    5,
    null,
  ],
  ["DuckDuckGo on iOS", `${iphone} Version/17.5 Mobile/15E148 DuckDuckGo/7 Safari/605.1.15`, 5, null],
  ["Opera on iOS", `${iphone} Version/17.5 Mobile/15E148 Safari/604.1 OPT/4.7.0`, 5, null],
  ["Instagram's browser on iOS", `${iphone} Mobile/15E148 Instagram 334.0.0.0`, 5, null],
  ["a bare web view on iOS", `${iphone} Mobile/15E148`, 5, null],
  ["the Google app on iOS", `${iphone} GSA/320.0 Mobile/15E148 Safari/604.1`, 5, null],
  ["Safari on a Mac", `${macintosh} Version/17.5 Safari/605.1.15`, 0, "mac"],
  ["Safari 16 on a Mac, with no Add to Dock", `${macintosh} Version/16.6 Safari/605.1.15`, 0, null],
  ["Chrome on a Mac", `${blink} Chrome/126.0.0.0 Safari/537.36`, 0, null],
  ["Edge on a Mac", `${blink} Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0`, 0, null],
  ["Firefox on a Mac", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:127.0) Gecko/20100101 Firefox/127.0", 0, null],
  ["Firefox on Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:127.0) Gecko/20100101 Firefox/127.0", 0, null],
  [
    "Chrome on Android, which asks by prompt",
    "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
    5,
    null,
  ],
];

describe("installSteps", () => {
  it.each(cases)("%s", (_name, userAgent, touchPoints, expected) => {
    expect(installSteps(userAgent, touchPoints)).toBe(expected);
  });
});
