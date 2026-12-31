import { readFileSync } from "node:fs";

/** Lichess open database, October 2026 (CC0): moves only, a game a line. */
export const lichessGames = () =>
  readFileSync(new URL("./t216-games.txt", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((line) => line.split(" "));
