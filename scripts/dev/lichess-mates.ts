import { Chess } from "chess.js";

export type LichessRow = {
  id: string;
  fen: string;
  moves: string;
  rating: number;
  popularity: number;
  plays: number;
  themes: string;
  gameUrl: string;
};

export type Converted = {
  id: string;
  gameId: string;
  rating: number;
  popularity: number;
  plays: number;
  /** White to move, move clocks `0 1`. */
  fen: string;
  mateIn: 1 | 2;
  /** The Lichess solution's first move, in the converted orientation. */
  key: string;
};

const flipSquare = (square: string) => `${square[0]}${9 - Number(square[1])}`;

const flipMove = (uci: string) =>
  `${flipSquare(uci.slice(0, 2))}${flipSquare(uci.slice(2, 4))}${uci.slice(4)}`;

const swapCase = (text: string) =>
  [...text]
    .map((char) =>
      char === char.toLowerCase() ? char.toUpperCase() : char.toLowerCase(),
    )
    .join("");

/** Mirrors ranks, swaps colours and rights, and gives Black's move to White. */
export function flipFen(fen: string) {
  const [placement, , castling, enPassant] = fen.split(" ");
  const flipped = placement.split("/").toReversed().map(swapCase).join("/");
  const rights =
    castling === "-"
      ? "-"
      : [...swapCase(castling)]
          .toSorted((a, b) => "KQkq".indexOf(a) - "KQkq".indexOf(b))
          .join("");
  const target = enPassant === "-" ? "-" : flipSquare(enPassant);
  return `${flipped} w ${rights} ${target} 0 1`;
}

/**
 * A Lichess puzzle row as a White-to-move position and its key move, or null when it is not a mate in 1 or 2.
 * Lichess's FEN is before the opponent's move; the puzzle starts after the first move of the list.
 */
export function convertRow(row: LichessRow): Converted | null {
  const moves = row.moves.split(" ");
  const themes = row.themes.split(" ");
  const mateIn = themes.includes("mateIn1")
    ? 1
    : themes.includes("mateIn2")
      ? 2
      : null;
  if (!mateIn || moves.length !== 2 * mateIn) return null;

  const chess = new Chess(row.fen);
  const [first, ...solution] = moves;
  try {
    chess.move({
      from: first.slice(0, 2),
      to: first.slice(2, 4),
      promotion: first[4],
    });
  } catch {
    return null;
  }
  const black = chess.turn() === "b";
  const fen = black
    ? flipFen(chess.fen())
    : `${chess.fen().split(" ").slice(0, 4).join(" ")} 0 1`;
  return {
    id: row.id,
    gameId: /lichess\.org\/(?:game\/)?([A-Za-z0-9]{8})/.exec(row.gameUrl)?.[1] ?? "",
    rating: row.rating,
    popularity: row.popularity,
    plays: row.plays,
    fen,
    mateIn,
    key: black ? flipMove(solution[0]) : solution[0],
  };
}

/** The CSV fields of the Lichess puzzle database; none contains a quoted comma. */
export function parseRow(line: string): LichessRow {
  const [id, fen, moves, rating, , popularity, plays, themes, gameUrl] =
    line.split(",");
  return {
    id,
    fen,
    moves,
    rating: Number(rating),
    popularity: Number(popularity),
    plays: Number(plays),
    themes,
    gameUrl,
  };
}
