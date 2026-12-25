import { createInsertSchema } from "drizzle-orm/zod";
import { z } from "zod";
import {
  EVENT_KINDS,
  INSTALL_KINDS,
  JOURNEY_HOST_MAX_LENGTH,
  JOURNEY_MAX_STEPS,
  JOURNEY_PATH_MAX_LENGTH,
  NOTICE_VERSION,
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
  .pick({ visitorId: true, standalone: true })
  .extend({ visitorId: z.uuid().optional() });

type PuzzleKind = Extract<(typeof EVENT_KINDS)[number], { takesPuzzle: true }>["key"];
const puzzleKinds = EVENT_KINDS.flatMap((kind) =>
  kind.takesPuzzle ? [kind.key] : [],
) as [PuzzleKind, ...PuzzleKind[]];

type ContextKind = Extract<(typeof EVENT_KINDS)[number], { takesPuzzle: false; takesUtm: false; takesPath: false }>["key"];
type PromptKind = Exclude<ContextKind, (typeof INSTALL_KINDS)[number]>;
/** The prompts' kinds (T306). A visitor id sent with one is dropped, as the cookie notice does not name them. */
const promptKinds = EVENT_KINDS.flatMap((kind) =>
  kind.takesPuzzle || kind.takesUtm || kind.takesPath || INSTALL_KINDS.some((key) => key === kind.key)
    ? []
    : [kind.key],
) as [PromptKind, ...PromptKind[]];

/** A pathname: it starts with a slash and holds no query or fragment, as the `events_path_check` constraint says. */
const path = z.string().max(JOURNEY_PATH_MAX_LENGTH).regex(/^\/[^?#]*$/);
const referrerHost = z
  .string()
  .max(JOURNEY_HOST_MAX_LENGTH)
  .regex(/^[^/?#\s]+$/);
const step = z.object({ path, at: z.number().int().positive() });

export const eventSchema = z.discriminatedUnion("kind", [
  base.extend({
    kind: z.literal("landing"),
    utmSource: tag,
    utmMedium: tag.optional(),
    utmCampaign: tag.optional(),
  }),
  base.extend({ kind: z.enum(INSTALL_KINDS) }),
  base.omit({ visitorId: true }).extend({ kind: z.enum(promptKinds) }),
  base.extend({
    kind: z.enum(puzzleKinds),
    puzzleId: z.uuid(),
    id: z.uuid().optional(),
  }),
  base.extend({
    kind: z.literal("journey"),
    visitorId: z.uuid(),
    entry: step.extend({ referrerHost: referrerHost.optional() }).optional(),
    steps: z.array(step).max(JOURNEY_MAX_STEPS),
  }),
]);

export type EventBody = z.infer<typeof eventSchema>;

export const consentSchema = z.object({
  action: z.enum(["grant", "withdraw", "forget"]),
  visitorId: z.uuid(),
  noticeVersion: z.number().int().positive().max(NOTICE_VERSION),
});

export type ConsentBody = z.infer<typeof consentSchema>;
