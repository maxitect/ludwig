import { POSTER } from "@/config/scene-poster";
import { cn } from "@/utils/cn";

/** One class per poster so Tailwind sees each URL whole; only the theme's own image is fetched. */
const IMAGE = {
  desk: {
    desk: "bg-[url(/desk/poster-desk-desk-paper.webp)] ink:bg-[url(/desk/poster-desk-desk-ink.webp)]",
    casebook: "bg-[url(/desk/poster-desk-casebook-paper.webp)] ink:bg-[url(/desk/poster-desk-casebook-ink.webp)]",
  },
  easel: {
    desk: "bg-[url(/desk/poster-easel-desk-paper.webp)] ink:bg-[url(/desk/poster-easel-desk-ink.webp)]",
    casebook: "bg-[url(/desk/poster-easel-casebook-paper.webp)] ink:bg-[url(/desk/poster-easel-casebook-ink.webp)]",
  },
} as const;

/** The easel's poster fills the hero's framed height (above the control band); its own band runs on below. */
const EASEL_SIZE = `auto calc((100% - 4rem - env(safe-area-inset-bottom)) * ${POSTER.easel.height / (POSTER.easel.height - POSTER.easel.clear)})`;

/**
 * What a hero holds while its scene loads (T284): a still of the empty scene (the desk or the easel, with the Casebook
 * at rest, or on `/casebook` not yet in hand), framed as the scene frames it, so the scene's first frame lands on it in
 * place and fades in over it. Hidden once the scene has faded in.
 */
export function ScenePoster({ scene, route, gone }: { scene: "desk" | "easel"; route: "desk" | "casebook"; gone: boolean }) {
  return (
    <div
      aria-hidden="true"
      data-scene-poster={scene}
      className={cn(
        "absolute inset-0 bg-top bg-no-repeat transition-[visibility]",
        IMAGE[scene][route],
        gone && "invisible delay-300",
      )}
      style={{ backgroundSize: scene === "desk" ? "auto 100%" : EASEL_SIZE }}
    />
  );
}
