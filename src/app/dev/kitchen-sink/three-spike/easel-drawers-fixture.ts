import type { Drawer } from "@/components/desk/desk-scene/model";

const sheet = (id: string, typeKey: string, slug: string, title: string, typeName: string) => ({
  id,
  typeKey,
  href: `/puzzles/${typeKey}/${slug}`,
  title,
  typeName,
  difficulty: 2,
  solved: false,
});

const NOTE = sheet("spike-under-the-pad", "anagram", "under-the-pad", "Under the Pad", "Anagram");
const ODDS = sheet("spike-odds-and-ends", "odd-one-out", "odds-and-ends", "Odds and Ends", "Odd One Out");
const LEADS = [
  sheet("spike-note-by-the-till", "caesar", "the-note-by-the-till", "The Note by the Till", "Caesar Cipher"),
  sheet("spike-four-at-the-counter", "knights-knaves", "four-at-the-counter", "Four at the Counter", "Knights and Knaves"),
  sheet("spike-pawn-tickets", "napkin-maths", "the-pawn-tickets", "The Pawn Tickets", "Napkin Maths"),
];

/**
 * What `getDeskDrawers` returns for a player who has found the note and so opened the left top drawer (its key left in
 * the lock), has not reached 20 solves (the right top drawer stays locked), and has one lead of the case file solved.
 * The kitchen sink has no session, so the prototype is fed this and never calls the data layer.
 */
export const SPIKE_DRAWERS: Drawer[] = [
  {
    place: "left-top",
    locked: false,
    keyed: true,
    sheets: [],
    caseFiles: [
      {
        slug: "the-pawnbrokers-window",
        title: "The Pawnbroker's Window",
        report: [
          "Cambridge City Police. Report of theft, Mill Road, Tuesday 3 March. Reporting officer: Sgt. D. Okafor.",
          "At 7.40 am Mr Leonard Hart, pawnbroker, reported a gentleman's gold watch missing from the second tray of his window display. The window was locked, the glass whole and the shutter down when he arrived. Nothing else was taken.",
          "Four people were in the shop at closing the night before: Mr Hart; his assistant, Miss Mabel Rees; his nephew, Mr Edwin Hart, who keeps a key to the back door; and Mrs Ruth Ames, a customer redeeming a ring.",
          "A folded note was found under the till drawer, written in a simple shift of the alphabet. Mr Hart could not read it. Mr J. Taylor, a puzzle setter assisting the inquiry, read it at the counter.",
        ],
        closed: false,
        sheets: LEADS.map((lead, index) => ({ ...lead, solved: index === 0 })),
      },
    ],
  },
  { place: "left-middle", locked: false, keyed: false, sheets: [ODDS], caseFiles: [] },
  { place: "left-bottom", locked: false, keyed: false, sheets: [], caseFiles: [] },
  { place: "right-top", locked: true, message: "Opens with 20 solves (you have 12)." },
  { place: "right-middle", locked: false, keyed: false, sheets: [], caseFiles: [] },
  { place: "right-bottom", locked: false, keyed: false, sheets: [], caseFiles: [] },
  { place: "under-pad", locked: false, keyed: false, sheets: [{ ...NOTE, solved: true }], caseFiles: [] },
];
