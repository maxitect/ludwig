"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { Plan } from "@/puzzles/scene-difference/schema";
import type { RenderShot } from "./render-canvas";

const RenderCanvas = dynamic(() => import("./render-canvas"), { ssr: false });

/**
 * Reads the shot from the query once mounted. A generated room's `plan` comes from the server, by the key in the query, so
 * that no plan is in the page's JavaScript. A script can then ask for others without
 * a reload, of rooms no scene is registered for too: it sends a `scene-shot` event with the next one (`gen-scene`).
 */
export function RenderStage({ plan }: { plan?: Plan }) {
  const [shot, setShot] = useState<RenderShot | null>(null);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.has("scene")) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the query is only readable after mount
      setShot({
        id: 0,
        scene: plan ?? query.get("scene") ?? "",
        viewpoint: query.get("viewpoint") ?? "",
        altered: query.get("version") === "altered",
      });
    }
    // Every event brings its plan afresh: the one already drawn is kept, so another view of it rebuilds no geometry.
    const next = (event: Event) => {
      const { detail } = event as CustomEvent<RenderShot>;
      setShot((last) => (last && JSON.stringify(last.scene) === JSON.stringify(detail.scene) ? { ...detail, scene: last.scene } : detail));
    };
    window.addEventListener("scene-shot", next);
    document.documentElement.dataset.sceneStage = "ready";
    return () => window.removeEventListener("scene-shot", next);
  }, [plan]);
  return <main className="p-0">{shot && <RenderCanvas {...shot} />}</main>;
}
