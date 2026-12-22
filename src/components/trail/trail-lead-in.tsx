import { LEAD_INS } from "@/config/trail";
import { LeadInText } from "./lead-in-text";

/** The line above a solver: two text lines at desk width, the height the panel layout takes off through `--lead-in`. */
export const leadInClass =
  "print:hidden m-0 max-w-2xl border-l-2 border-current pl-3 text-sm desk:-mb-5 desk:h-10 desk:max-w-none touch:mt-[max(0.5rem,env(safe-area-inset-top))] touch:mr-[max(0.5rem,env(safe-area-inset-right))] touch:mb-2 touch:ml-[max(0.5rem,env(safe-area-inset-left))] touch:pl-2 touch:shrink-0";

/** The lead-in of a trail step, by puzzle slug; renders nothing for any other puzzle. Identical for every visitor, so it adds no cache variant. The lookup stays on the server, so no other step's lead-in reaches the client. */
export function TrailLeadIn({ slug }: { slug: string }) {
  const leadIn = LEAD_INS[slug];
  if (!leadIn) return null;
  return (
    <p data-trail-lead-in className={leadInClass}>
      <LeadInText>{leadIn}</LeadInText>
    </p>
  );
}
