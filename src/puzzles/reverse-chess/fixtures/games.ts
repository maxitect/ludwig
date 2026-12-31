import { readFileSync } from "node:fs";

/** Lichess open database, October 2026 (CC0): moves only, a game a line. */
export const lichessGames = () =>
  readFileSync(new URL("./t216-games.txt", import.meta.url), "utf8")
    .trim()
    .split("\n")
    .map((line) => line.split(" "));

/** The games in quarters, so that no one test nears its timeout on a busy machine. */
export const gameBatches = () => {
  const games = lichessGames();
  return [0, 250, 500, 750].map((from) => ({
    from,
    games: games.slice(from, from === 750 ? undefined : from + 250),
  }));
};
