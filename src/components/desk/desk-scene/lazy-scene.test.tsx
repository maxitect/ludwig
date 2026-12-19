// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { useEffect, useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startScene, useLazyScene } from "./lazy-scene";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.cookie = "device-tier=; path=/; max-age=0";
  document.documentElement.removeAttribute("data-flat-desk");
  document.documentElement.removeAttribute("data-reduce-motion");
  document.body.replaceChildren();
});

function stubDisplayed() {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private readonly callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([new DOMRect()] as unknown as DOMRectList);
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ getExtension: () => null } as unknown as RenderingContext);
}

it("fetches the chunk once while the caller re-renders, with no images given", async () => {
  stubDisplayed();
  const load = vi.fn(() => new Promise<{ default: () => null }>(() => {}));
  function Hero() {
    const hero = useRef<HTMLDivElement>(null);
    const [renders, setRenders] = useState(0);
    useEffect(() => {
      if (renders < 5) setRenders(renders + 1);
    }, [renders]);
    useLazyScene(hero, load, false);
    return <div ref={hero} />;
  }
  await act(async () => {
    render(<Hero />);
  });
  expect(load).toHaveBeenCalledTimes(1);
});

it.each([
  [false, 1],
  [true, 0],
])("on a weak device with no saved view, plainOnWeak %s fetches the chunk %i times", async (plainOnWeak, calls) => {
  document.cookie = "device-tier=weak; path=/";
  stubDisplayed();
  const load = vi.fn(() => new Promise<{ default: () => null }>(() => {}));
  function Hero() {
    const hero = useRef<HTMLDivElement>(null);
    useLazyScene(hero, load, false, { plainOnWeak });
    return <div ref={hero} />;
  }
  await act(async () => {
    render(<Hero />);
  });
  expect(load).toHaveBeenCalledTimes(calls);
});

describe("startScene", () => {
  function page({ hero = true, matches = true }: { hero?: boolean; matches?: boolean } = {}) {
    stubDisplayed();
    vi.stubGlobal("matchMedia", (query: string) => ({ matches, media: query }));
    if (hero) {
      const node = document.createElement("div");
      node.setAttribute("data-desk-scene", "static");
      document.body.append(node);
    }
    document.cookie = "device-tier=capable; path=/";
    return vi.fn(() => new Promise<unknown>(() => {}));
  }

  it("fetches the chunk where the hero is on the page and the scene would show", () => {
    const load = page();
    startScene("[data-desk-scene]", "(aspect-ratio >= 1/1)", load);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["no hero on the page", () => page({ hero: false })],
    ["the wrong shape or reduced motion", () => page({ matches: false })],
    ["the account's reduced motion", () => (document.documentElement.setAttribute("data-reduce-motion", ""), page())],
    ["the plain view", () => (document.documentElement.setAttribute("data-flat-desk", ""), page())],
    [
      "a weak device",
      () => {
        const load = page();
        document.cookie = "device-tier=weak; path=/";
        return load;
      },
    ],
  ])("fetches nothing with %s", (_, arrange) => {
    const load = arrange();
    startScene("[data-desk-scene]", "(aspect-ratio >= 1/1)", load);
    expect(load).not.toHaveBeenCalled();
  });

  it("fetches nothing without WebGL 2", async () => {
    const load = page();
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    vi.resetModules();
    const fresh = await import("./lazy-scene");
    fresh.startScene("[data-desk-scene]", "(aspect-ratio >= 1/1)", load);
    expect(load).not.toHaveBeenCalled();
  });
});
