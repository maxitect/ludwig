import type { DeskContent } from "../scripts/seed-desk";

/** What is kept in the Desk's drawers beyond the hidden puzzles' own files, and what opens the locked ones. */
export const desk = {
  caseFiles: [
    {
      slug: "the-pawnbrokers-window",
      title: "The Pawnbroker's Window",
      place: "left-top",
      report: [
        "Cambridge City Police. Report of theft, Mill Road, Tuesday 3 March. Reporting officer: Sgt. D. Okafor.",
        "At 7.40 am Mr Leonard Hart, pawnbroker, reported a gentleman's gold watch missing from the second tray of his window display. The window was locked, the glass whole and the shutter down when he arrived. Nothing else was taken.",
        "Four people were in the shop at closing the night before: Mr Hart; his assistant, Miss Mabel Rees; his nephew, Mr Edwin Hart, who keeps a key to the back door; and Mrs Ruth Ames, a customer redeeming a ring.",
        { revealPosition: 1, body: "A folded note was found under the till drawer, written in a simple shift of the alphabet. Mr Hart could not read it. Mr J. Taylor, a puzzle setter assisting the inquiry, read it at the counter." },
        { revealPosition: 2, body: "The statements taken that evening were set side by side. Only one account could not stand with the others." },
        { revealPosition: 3, body: "The pawn book showed what was lent on each watch that week. The sum lent on the missing watch matched a loan entered that morning, under a false name, at Mr Hart's other shop." },
        { closesCase: true, body: "An arrest was made at 2.15 pm and the watch recovered from the culprit's lodgings. Case closed." },
      ],
    },
  ],
  locks: [
    {
      place: "left-top",
      hint: "The key is somewhere on this desk, under something you tear a page from every day.",
      keys: [{ type: "anagram", slug: "under-the-pad" }],
    },
    {
      place: "right-top",
      solveThreshold: 20,
    },
  ],
} satisfies DeskContent;
