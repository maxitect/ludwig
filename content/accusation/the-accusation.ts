import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/accusation/schema";

export const meta = {
  slug: "the-accusation",
  title: "The Accusation",
  difficulty: 3,
  sourceNote: "Original puzzle by the Ludwig authors.",
  publishedAt: stepPublishedAt(7),
  volume: "the-snowed-in-case",
  volumePosition: 7,
} satisfies ContentMeta;

export const content = {
  brief:
    "Mrs Quill is dead in a room locked from the inside, and six people owed her. Name who killed her, how they got in, and when. All three must be right, and what you have learned settles every one.",
  summingUp:
    "Room 12 was once the hotel's private dining room, and the old service lift still opens behind its panelling. Mrs Quill took that room every year because of it: her debtors came up from the pantry one at a time and the corridor never saw them. At eleven on Christmas Eve she wanted the upper floor empty of staff, and she asked Pym, as the price of another month on the mortgage, to see to it. Pym moved the night staff about and took the front desk herself, without knowing why.\n\nSeven years ago Josiah Marrable did not die of his heart. Mrs Quill wanted the firm, and Dr Maddox, who owed her, signed the certificate that said he had. Mrs Quill has owned her since: an unpaid physician, a companion, a servant who carries the bags. This Christmas Maddox saved everything she had to buy the letter that proves it.\n\nMaddox came up in the lift at eleven, as the note told her to, and brought what she owed. When Mrs Quill kept the money and raised the price, Maddox used the fire iron, wiped it, put it back in its stand and went down the way she came, before the clock stopped the lift at midnight. She left the money: it is still in the ledger, uncounted against any name. The door was never unlocked because nobody used it. Mrs Quill arranged her killer's way in herself.",
  options: {
    who: [
      "Ines Bell",
      "Tobias Crane",
      "Colonel Aubrey Finch",
      "Dr Nell Maddox",
      "Hester Pym",
      "Jasper Thorne",
    ],
    how: [
      "With the pass key, through the corridor door",
      "Through the connecting door from Room 11",
      "By the window, from the balcony",
      "Down the chimney",
      "By the old service lift",
    ],
    when: [
      "Between ten and eleven",
      "Between eleven and midnight",
      "Between midnight and two",
      "Between two and four",
      "Between four and dawn",
    ],
  },
  facts: [
    {
      sentence:
        "Ines Bell went on leave on the twenty-third, before the snow, and Room 11, which shares a door with Room 12, has been sealed for repairs ever since.",
      source: { typeKey: "acrostic", slug: "the-guest-register" },
      eliminates: ["Ines Bell", "Through the connecting door from Room 11"],
    },
    {
      sentence:
        "Mrs Quill told someone to come at eleven by any way but the corridor.",
      source: { typeKey: "caesar", slug: "the-note-under-the-door" },
      eliminates: [
        "With the pass key, through the corridor door",
        "Between ten and eleven",
      ],
    },
    {
      sentence:
        "The window was frozen shut under unbroken snow, and the fire in Room 12 burned all night.",
      source: { typeKey: "scene-difference", slug: "room-12-3d" },
      eliminates: ["By the window, from the balcony", "Down the chimney"],
    },
    {
      sentence:
        "The lift runs off the hall clock, and at midnight the clock drops its catch and the lift is dead until morning.",
      source: { typeKey: "gear-train", slug: "the-hall-clock" },
      eliminates: [
        "Between midnight and two",
        "Between two and four",
        "Between four and dawn",
      ],
    },
    {
      sentence:
        "Thorne and the Colonel gave the same last move for their game, it is the only move the board allows, and so they were at that table until midnight.",
      source: { typeKey: "reverse-chess", slug: "the-lounge-game" },
      eliminates: ["Colonel Aubrey Finch", "Jasper Thorne"],
    },
    {
      sentence:
        "Mrs Pym reshuffled the night staff at eleven and then stood at the front desk until dawn, in full view of the hall, while Crane spent the night shut in the boiler room.",
      source: { typeKey: "rota", slug: "the-night-rota" },
      eliminates: ["Tobias Crane", "Hester Pym"],
    },
  ],
} satisfies Content;
