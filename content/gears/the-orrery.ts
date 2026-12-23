import type { ContentMeta } from "../../scripts/content-files";
import { secondCasePublishedAt } from "../../src/config/second-case";
import type { Content } from "../../src/puzzles/gears/schema";

export const meta = {
  slug: "the-orrery",
  title: "The Orrery",
  difficulty: 3,
  sourceNote: "Generated with the gear generator (seed the-orrery, easy preset), chosen by the Ludwig authors and published unedited.",
  publishedAt: secondCasePublishedAt(),
  hidden: { caseSlug: "the-missing-moon", casePosition: 4 },
} satisfies ContentMeta;

export const content = {
  slotCount: 12,
  mIn: 5,
  mOut: 1,
  maxAdjustments: 0,
  occlusion: false,
  generatorSeed: null,
  gears: [
    { label: "A", teeth: 8, startSlot: 2, initialOffset: 6, halfWidthDeg: 45, isDriver: false },
    { label: "B", teeth: 16, startSlot: 3, initialOffset: 10, halfWidthDeg: 45, isDriver: false },
    { label: "C", teeth: 16, startSlot: 4, initialOffset: 5, halfWidthDeg: 45, isDriver: true },
    { label: "D", teeth: 16, startSlot: 5, initialOffset: 13, halfWidthDeg: 45, isDriver: false },
    { label: "E", teeth: 8, startSlot: 8, initialOffset: 2, halfWidthDeg: 45, isDriver: false },
    { label: "F", teeth: 16, startSlot: 9, initialOffset: 2, halfWidthDeg: 45, isDriver: false },
    { label: "G", teeth: 16, startSlot: 10, initialOffset: 13, halfWidthDeg: 45, isDriver: false },
  ],
  meshes: [
    { a: "A", b: "B" },
    { a: "B", b: "C" },
    { a: "C", b: "D" },
    { a: "D", b: "E" },
    { a: "E", b: "F" },
    { a: "F", b: "G" },
  ],
  solution: {
    crank: 14,
    convergence: 2,
    killerLabel: "D",
    swaps: [],
  },
} satisfies Content;
