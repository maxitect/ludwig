import type { DeskContent } from "../scripts/seed-desk";

/** What is kept in the Desk's drawers beyond the hidden puzzles' own files, and what opens the shut ones. */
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
    {
      slug: "the-missing-moon",
      title: "The Missing Moon",
      place: "right-bottom",
      report: [
        "Cambridge City Police. Report of theft, the Lanyon Room, Tuesday 12 January. Reporting officer: Sgt. D. Okafor.",
        "At 9.00 on Monday evening, with the case room cleared, a photograph for the members' newsletter showed the Moon on its wire. At 9.30 the street door, which is the only way in or out, was locked and the alarm set. At 7.00 this morning the alarm was as it had been left, and the Moon was not.",
        "Four people had the run of the building that evening: Miss Vesey, curator; Mr Ashdown, who looks after the orrery; Dr Sethi, chairman of the trustees; and Mrs Pike, who cleans. The members were gone by nine. When each of the four left is not agreed. Members and trustees sign a slip at the door as they go; those who work there do not. The counter on the street door, which takes arrivals only, shows none after eight.",
        "The cameras in the case room recorded nobody between 9.00 and 9.30. The room has two doors, one from the front hall and one from the workshop, which is kept locked. Miss Vesey, Mr Ashdown and Dr Sethi each have a key to it, and none was lent. The glass case has a catch and no lock.",
        "A search of the building and of every bag found no Moon. The orrery was not turned, for fear of harm to it. Its one winding key is enclosed with this file, for Mr J. Taylor, a puzzle setter assisting the inquiry.",
        { revealPosition: 1, body: "The note on the curator's desk can now be read. The station bears it out: Miss Vesey caught the train it names, and was met at the other end at nine." },
        { revealPosition: 2, body: "The door slips are back in order, each with its hour. Nobody has disowned one." },
        { revealPosition: 3, body: "One way to the case is seen by no camera, and there is only the one. It begins at the workshop door. From the front hall there is none." },
        { revealPosition: 4, body: "The wheels come to a line at one setting, and one of them is not the maker's." },
        { closesCase: true, body: "The rest of this report has not been written up." },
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
    {
      place: "right-bottom",
      fastening: "jam",
      hint: "Something is caught behind it.",
      keys: [{ type: "anagram", slug: "exhibit-1" }],
    },
  ],
} satisfies DeskContent;
