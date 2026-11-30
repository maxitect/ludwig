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
      source: { typeKey: "spot-difference", slug: "room-12" },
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
