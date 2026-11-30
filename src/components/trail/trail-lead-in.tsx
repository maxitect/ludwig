import { LEAD_INS } from "@/config/trail";

/** The lead-in of a trail step, by puzzle slug; renders nothing for any other puzzle. Identical for every visitor, so it adds no cache variant. */
export function TrailLeadIn({ slug }: { slug: string }) {
  const leadIn = LEAD_INS[slug];
  if (!leadIn) return null;
  return (
    <p
      data-trail-lead-in
      className="m-0 max-w-2xl border-l-2 border-current pl-3 text-sm touch:shrink-0 touch:px-4 touch:py-2"
    >
      {leadIn}
    </p>
  );
}
