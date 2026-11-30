import { TextLines } from "../_shared/preview/text-block";
import { KINDS, type Payload } from "./schema";

const HEADINGS = { who: "Who", how: "How", when: "When" } as const;

export function Preview({ payload: { options } }: { payload: Payload }) {
  return (
    <TextLines
      lines={KINDS.map((kind) => ({
        accent: `${HEADINGS[kind]}: `,
        text: options
          .filter((option) => option.kind === kind)
          .map(({ label }) => label)
          .join(", "),
      }))}
      width={30}
    />
  );
}
