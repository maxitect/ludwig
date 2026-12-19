// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { useEffect, useRef, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { useLazyScene } from "./lazy-scene";

afterEach(() => {
  cleanup();
  document.cookie = "device-tier=; path=/; max-age=0";
});

it("fetches the chunk once while the caller re-renders, with no images given", async () => {
  document.cookie = "device-tier=capable; path=/";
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
