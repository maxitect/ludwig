import type { MetadataRoute } from "next";
import { QUICK_PLAY_KINDS } from "@/config/quick-play";
import { SCREENSHOTS } from "@/config/screenshots";
import { themeColors } from "@/config/theme-colors";

const shortcutIcon = {
  src: "/icons/icon-192.png",
  sizes: "192x192",
  type: "image/png",
};

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Ludwig.",
    short_name: "Ludwig",
    description:
      "A fan-made puzzle site in the style of the BBC One drama Ludwig.",
    display: "standalone",
    start_url: "/",
    scope: "/",
    background_color: themeColors.ink,
    theme_color: themeColors.ink,
    shortcuts: [
      { name: "Play anything", url: "/play" },
      ...QUICK_PLAY_KINDS.filter(({ key }) =>
        ["crossword", "sudoku"].includes(key),
      ).map(({ key, label }) => ({ name: label, url: `/play/${key}` })),
    ].map((shortcut) => ({ ...shortcut, icons: [shortcutIcon] })),
    // With these Chrome shows its full install sheet, not the small bar. Made by `scripts/dev/make-screenshots.ts`.
    screenshots: SCREENSHOTS.map(({ name, form_factor, width, height, scale, label }) => ({
      src: `/screenshots/${name}.png`,
      sizes: `${width * scale}x${height * scale}`,
      type: "image/png",
      form_factor,
      label,
    })),
    icons: [
      shortcutIcon,
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
