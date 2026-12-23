/** Fired when the account took a puzzle's offline work over the state it already held. */
export const MERGED_EVENT = "ludwig:merged";

export type MergedDetail = { puzzleId: string; state: unknown };
