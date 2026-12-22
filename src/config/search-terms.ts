/**
 * Pages that search shows for the general term in their title (T305), keyed `<type>/<slug>` or `<type>`. Their snippet
 * leads with the puzzle, and `meaning` is printed on a solve page whose term a visitor may have come to look up.
 */
export const TERM_PAGES: Readonly<Record<string, { meaning?: string }>> = {
  "reverse-chess/passing-pawn": {
    meaning:
      "In chess, a passed pawn has no enemy pawn ahead on its own or a neighbouring file; a backward pawn trails its neighbours and cannot safely advance.",
  },
  "reverse-chess/underpromotion": {
    meaning:
      "In chess, underpromotion means turning a pawn that reaches the far end into a knight, bishop or rook instead of a queen.",
  },
  "book-cipher": {},
  "knights-knaves": {},
};
