import type { MetadataRoute } from "next";
import { QUICK_PLAY_KINDS } from "@/config/quick-play";
import { themeColors } from "@/config/theme-colors";

const shortcutIcon = {
  src: "/icons/icon-192.png",
  sizes: "192x192",
  type: "image/png",
};

export default function manifest(): MetadataRoute.Manifest {
  return {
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
