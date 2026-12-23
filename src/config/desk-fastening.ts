import type { deskLocks } from "@/db/schema";

export type Fastening = (typeof deskLocks.$inferSelect)["fastening"];

/** The words for a shut drawer, by what holds it: on its button, its card holder and the solve page of a puzzle in it. */
export const FASTENING_WORDS = {
  lock: { state: "locked", caption: "Locked", pageTitle: "A locked drawer" },
  jam: { state: "stuck", caption: "Stuck", pageTitle: "A shut drawer" },
} satisfies Record<Fastening, { state: string; caption: string; pageTitle: string }>;

/** What a jammed drawer says on each pull. A lock's words are its content's hint, or `lockMessage`. */
export const JAM_PULLS = ["Something is caught behind it.", "It gave a little.", "The paper comes away."] as const;

export const PULLS_TO_FREE = JAM_PULLS.length;
