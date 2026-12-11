import { createInsertSchema } from "drizzle-orm/zod";
import { z } from "zod";
import {
  EVENT_KINDS,
  UTM_MAX_LENGTH,
} from "@/config/analytics";
import { events } from "@/db/schema";

/** A tag as a slug: it is shown in reports and stored, so nothing free-form gets in. */
const tag = z
  .string()
  .trim()
  .toLowerCase()
  .max(UTM_MAX_LENGTH)
  .regex(/^[a-z0-9][a-z0-9._~-]*$/);

const base = createInsertSchema(events)
  .pick({ visitorId: true })
  .extend({ visitorId: z.uuid().optional() });

const puzzleKinds = EVENT_KINDS.flatMap((kind) =>
  kind.takesPuzzle ? [kind.key] : [],
) as [string, ...string[]];

export const eventSchema = z.discriminatedUnion("kind", [
  base.extend({
    kind: z.literal("landing"),
    utmSource: tag,
    utmMedium: tag.optional(),
    utmCampaign: tag.optional(),
  }),
  base.extend({
    kind: z.enum(puzzleKinds),
    puzzleId: z.uuid(),
  }),
]);

export type EventBody = z.infer<typeof eventSchema>;

export const consentSchema = z.object({
  action: z.enum(["grant", "withdraw", "forget"]),
  visitorId: z.uuid(),
  noticeVersion: z.number().int().positive(),
});

export type ConsentBody = z.infer<typeof consentSchema>;
