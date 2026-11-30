import type { ContentMeta } from "../../scripts/content-files";
import { stepPublishedAt } from "../../src/config/trail";
import type { Content } from "../../src/puzzles/rota/schema";

export const meta = {
  slug: "the-night-rota",
  title: "The Night Rota",
  difficulty: 4,
  sourceNote: "Original puzzle by the Ludwig authors.",
  publishedAt: stepPublishedAt(6),
  volume: "the-snowed-in-case",
  volumePosition: 6,
} satisfies ContentMeta;

export const content = {
  brief:
    "The night staff were reshuffled at the eleven o'clock change. Tobias Crane was found at seven in the boiler room, **D7**, whose door opens only from outside. The rota had him at the front desk, **C6**.",
  victimName: "Tobias Crane",
  workers: [
    { name: "Hester Pym", intended: { file: "e", rank: 7 }, final: { file: "c", rank: 6 } },
    { name: "Tobias Crane", intended: { file: "c", rank: 6 }, final: { file: "d", rank: 7 } },
    { name: "Dora", intended: { file: "e", rank: 6 }, final: { file: "e", rank: 7 } },
    { name: "Wilf", intended: { file: "c", rank: 7 }, final: { file: "c", rank: 7 } },
    { name: "Ada", intended: { file: "d", rank: 7 }, final: { file: "d", rank: 6 } },
    { name: "Enid", intended: { file: "d", rank: 6 }, final: { file: "e", rank: 6 } },
  ],
  clues: [
    {
      displayText: "Every change was made between neighbouring posts, one across or one up or down. Nobody crossed the house.",
      kind: "adjacent_only",
      speakerName: "Wilf",
    },
    { displayText: "The night book records no more than 4 changes.", kind: "max_swaps", maxSwaps: 4 },
    {
      displayText: "I never ask for a change. I go where I am sent.",
      kind: "not_instigator",
      workerName: "Dora",
      speakerName: "Dora",
    },
    { displayText: "Nobody changed into or out of C7, the boot room, all night.", kind: "unpowered_square", file: "c", rank: 7 },
    {
      displayText: "I was never up on row 7 that night. I had the dining room to lay.",
      kind: "never_in_rank",
      rank: 7,
      workerName: "Enid",
      speakerName: "Enid",
    },
  ],
  solution: {
    instigatorName: "Hester Pym",
    swaps: [
      { a: "Hester Pym", b: "Dora", excuse: "Hester Pym told Dora that Mrs Quill wanted the staff off the upper floor from eleven, and changed posts with her." },
      { a: "Enid", b: "Hester Pym", excuse: "Hester Pym told Enid it was Mrs Quill's wish again, and asked her to take the post she had just been given." },
      { a: "Hester Pym", b: "Tobias Crane", excuse: "Hester Pym told Tobias Crane that Mrs Quill wanted the housekeeper at the front desk, and took his place." },
      { a: "Ada", b: "Tobias Crane", excuse: "Hester Pym sent Tobias Crane down to mind the boiler in Ada's place, and Ada came up to his." },
    ],
  },
} satisfies Content;
