import { TextLines } from "../_shared/preview/text-block";
import type { Payload } from "./schema";

const SHOWN = 3;

/** The letter's opening lines, unmarked: at most half of them, so neither the rule nor the whole message is on the card. */
export function Preview({ payload: { lines } }: { payload: Payload }) {
  const shown = Math.min(SHOWN, Math.ceil(lines.length / 2));
  return <TextLines lines={lines.slice(0, shown).map((text) => ({ text }))} />;
}
