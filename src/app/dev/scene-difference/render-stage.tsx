"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { RenderShot } from "./render-canvas";

const RenderCanvas = dynamic(() => import("./render-canvas"), { ssr: false });

/**
 * Reads the shot from the query once mounted, so the page itself stays static. A script can then ask for others without
 * a reload, of rooms no scene is registered for too: it sends a `scene-shot` event with the next one (`gen-scene`).
 */
export function RenderStage() {
  const [shot, setShot] = useState<RenderShot | null>(null);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.has("scene")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the query is only readable after mount
      setShot({
        id: 0,
        scene: query.get("scene") ?? "",
        viewpoint: query.get("viewpoint") ?? "",
        altered: query.get("version") === "altered",
      });
    }
    const next = (event: Event) => setShot((event as CustomEvent<RenderShot>).detail);
    window.addEventListener("scene-shot", next);
    document.documentElement.dataset.sceneStage = "ready";
    return () => window.removeEventListener("scene-shot", next);
  }, []);
  return <main className="p-0">{shot && <RenderCanvas {...shot} />}</main>;
}
