import type { DeskPlace } from "@/lib/data/desk-drawers";

const PREFIX = "#case-";

/** A link to the Desk with the case file in a drawer taken out of it. It names the drawer, never the case. */
export const caseFileHref = (place: DeskPlace) => `/${PREFIX}${place}`;

export const casePlaceInHash = (hash: string) => (hash.startsWith(PREFIX) ? hash.slice(PREFIX.length) : null);
