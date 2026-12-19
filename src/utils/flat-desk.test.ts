// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { deviceTier } from "./device-tier";
import { applyDeviceTier, applyFlatDesk, FLAT_DESK_ATTRIBUTE, flatDeskInitScript } from "./flat-desk";

const root = document.documentElement;
const flat = () => root.hasAttribute(FLAT_DESK_ATTRIBUTE);

function clear() {
  for (const name of ["flat-desk", "device-tier"]) document.cookie = `${name}=; path=/; max-age=0`;
  root.removeAttribute(FLAT_DESK_ATTRIBUTE);
}
beforeEach(clear);
afterEach(clear);

describe("the root attribute before first paint", () => {
  const run = (cookie: string) => {
    document.cookie = cookie;
    new Function(flatDeskInitScript)();
    return flat();
  };

  it("is plain for a saved plain choice, whatever the device", () => {
    expect(run("flat-desk=1; path=/")).toBe(true);
    clear();
    document.cookie = "device-tier=capable; path=/";
    expect(run("flat-desk=1; path=/")).toBe(true);
  });

  it("is 3D for a saved 3D choice, even on a weak device", () => {
    document.cookie = "device-tier=weak; path=/";
    expect(run("flat-desk=0; path=/")).toBe(false);
  });

  it("follows the verdict with no choice", () => {
    expect(run("device-tier=weak; path=/")).toBe(true);
    clear();
    expect(run("device-tier=capable; path=/")).toBe(false);
    clear();
    expect(run("other=1; path=/")).toBe(false);
  });
});

describe("applying a choice or a verdict", () => {
  it("lets a choice beat the verdict and the verdict decide when there is none", () => {
    applyDeviceTier("weak");
    expect(flat()).toBe(true);
    applyFlatDesk(false);
    expect(flat()).toBe(false);
    applyFlatDesk(null);
    expect(flat()).toBe(true);
    applyDeviceTier("capable");
    expect(flat()).toBe(false);
    applyFlatDesk(true);
    expect(flat()).toBe(true);
  });
});

describe("deviceTier", () => {
  it("takes a forced verdict, stores it, and keeps it", () => {
    window.history.pushState({}, "", "/?device-tier=weak");
    expect(deviceTier()).toBe("weak");
    window.history.pushState({}, "", "/");
    expect(deviceTier()).toBe("weak");
    expect(flat()).toBe(true);
  });

  it("is capable under automation without storing anything", () => {
    Object.defineProperty(navigator, "webdriver", { value: true, configurable: true });
    expect(deviceTier()).toBe("capable");
    expect(document.cookie).not.toContain("device-tier");
    Object.defineProperty(navigator, "webdriver", { value: false, configurable: true });
  });
});
