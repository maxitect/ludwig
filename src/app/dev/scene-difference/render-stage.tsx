"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const RenderCanvas = dynamic(() => import("./render-canvas"), { ssr: false });

type Shot = { scene: string; viewpoint: string; altered: boolean };

/** Reads the shot from the query once mounted, so the page itself stays static. */
export function RenderStage() {
  const [shot, setShot] = useState<Shot | null>(null);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query is only readable after mount
    setShot({
      scene: query.get("scene") ?? "",
      viewpoint: query.get("viewpoint") ?? "",
      altered: query.get("version") === "altered",
    });
  }, []);
  return <main className="p-0">{shot && <RenderCanvas {...shot} />}</main>;
}
