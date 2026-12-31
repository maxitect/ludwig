import { createInsertSchema, createSelectSchema } from "drizzle-orm/zod";
import { z } from "zod";
import { isInKit } from "./kit/sizes";
import {
  sceneDifferenceAttemptFound,
  sceneDifferenceDifferences,
  sceneDifferencePuzzles,
} from "./tables";

const puzzleSelect = createSelectSchema(sceneDifferencePuzzles, {
  sceneKey: (schema) => schema.min(1),
});
const puzzleInsert = createInsertSchema(sceneDifferencePuzzles, {
  sceneKey: (schema) => schema.min(1),
});
const differenceInsert = createInsertSchema(sceneDifferenceDifferences, {
  note: (schema) => schema.min(1),
});
const foundSelect = createSelectSchema(sceneDifferenceAttemptFound, {
  differenceIndex: (schema) => schema.min(0).max(14),
});

const millimetre = differenceInsert.shape.minX;

/** A point in scene space: integer millimetres, y up, the floor at y = 0. */
export const pointSchema = z.object({
  x: millimetre,
  y: millimetre,
  z: millimetre,
});

/** An axis-aligned box in scene millimetres, with `min` below `max` on every axis. */
export const boxSchema = z
  .object({ min: pointSchema, max: pointSchema })
  .refine(
    ({ min, max }) => min.x < max.x && min.y < max.y && min.z < max.z,
    { message: "a box's min must be below its max on every axis" },
  );

const vector = z.object({ x: z.number(), y: z.number(), z: z.number() });

/** A tap, as a ray in scene millimetres from the camera through the tapped point. Never a hit point or an object. */
export const raySchema = z.object({
  origin: vector,
  direction: vector.refine(({ x, y, z }) => x !== 0 || y !== 0 || z !== 0, {
    message: "a ray needs a direction",
  }),
});

const differenceSchema = z.object({
  region: boxSchema,
  note: differenceInsert.shape.note,
});

/** Every region and its note, with the index a find is saved under. Only `check`, the ray test and the two actions read it. */
export const solutionSchema = z.array(
  differenceSchema.extend({ index: foundSelect.shape.differenceIndex }),
);

export const answerSchema = z.object({
  rays: z.array(raySchema).min(1).max(15),
});

export const attemptSchema = z.object({
  found: z
    .array(foundSelect.shape.differenceIndex)
    .refine((found) => new Set(found).size === found.length, {
      message: "found differences must be distinct",
    }),
});

/** The differences are listed in order: the position is the stored `difference_index`. */
export const contentSchema = z.object({
  ...puzzleInsert.pick({ sceneKey: true }).shape,
  differences: z.array(differenceSchema).min(1).max(15),
});

/** A camera looking from `position` at `target`, upright (no roll). */
export const viewSchema = z.object({ position: pointSchema, target: pointSchema });

/**
 * The live camera, relative to the opening view: an orbit of `yaw` and `pitch` degrees about the opening target, then a
 * pan along the camera's right and up and a dolly along its view, in millimetres.
 */
export const cameraSchema = z.object({
  panX: z.number(),
  panY: z.number(),
  dolly: z.number(),
  yaw: z.number(),
  pitch: z.number(),
});

/** One piece of the kit placed in a room: flat, whole numbers and keys only, so it could be a row. */
export const placementSchema = z
  .strictObject({
    piece: z.string(),
    variant: z.string(),
    /** `rest`, or a state the piece defines: a candle burnt down, a drawer open. */
    state: z.string(),
    ...pointSchema.shape,
    yaw: z.int().min(-180).max(180),
  })
  .refine(({ piece, variant, state }) => isInKit(piece, variant, state), { message: "the kit has no such piece, variant or state" });

/**
 * A generated room as a plan: its shell, the kit pieces that are the same in both versions, and the changed ones before
 * and after. Its `Scene` is derived from it (`sceneOf`), and one component draws every plan.
 */
export const planSchema = z.strictObject({
  room: z.enum(["hotel-bedroom", "study", "parlour", "dining-room"]),
  width: z.int().min(4000).max(7000),
  depth: z.int().min(5000).max(7000),
  trim: z.enum(["plain", "dado", "battens"]),
  pieces: z.array(placementSchema).min(1),
  changes: z
    .array(
      z
        .strictObject({ before: placementSchema.nullable(), after: placementSchema.nullable() })
        .refine(({ before, after }) => before !== null || after !== null, { message: "a change places something in at least one room" }),
    )
    .min(1)
    .max(15),
});

/**
 * Strict, so no region or note can ride along. The count is derived from the rows, never stored. A generated room brings
 * its plan, which the page derives its scene from and draws, so no plan is in the page's JavaScript.
 */
export const payloadSchema = z
  .object({
    ...puzzleSelect.pick({ puzzleId: true, sceneKey: true }).shape,
    differenceCount: z.int().min(1).max(15),
    plan: planSchema.optional(),
  })
  .strict();

/** What a changed thing occupies in the original room and in the altered one; null where it is absent. */
export const changeSchema = z
  .object({
    key: z.string().min(1),
    before: boxSchema.nullable(),
    after: boxSchema.nullable(),
  })
  .refine(({ before, after }) => before !== null || after !== null, {
    message: "a change occupies something in at least one room",
  });

/**
 * A scene's static facts, kept in code beside its drawing (`scenes/<key>/scene.ts`). It holds no region, no note and no
 * difference index: `verify` matches changes to regions by containment.
 */
export const sceneSchema = z.object({
  bounds: boxSchema,
  /** The pane's width over its height, fixed so the live view and the renders frame alike. */
  aspect: z.number().positive(),
  /** Vertical field of view in degrees. */
  fov: z.number().positive().max(120),
  /** The opening view first, then the close ones the static mode offers. */
  viewpoints: z
    .array(viewSchema.extend({ key: z.string().regex(/^[a-z0-9-]+$/), label: z.string().min(1) }))
    .min(1)
    .max(5),
  limits: z.object({
    panX: z.number().nonnegative(),
    panY: z.number().nonnegative(),
    dollyMin: z.number().nonpositive(),
    dollyMax: z.number().nonnegative(),
    yaw: z.number().nonnegative(),
    pitch: z.number().nonnegative(),
  }),
  /** The things that are the same in both rooms, beyond the walls and floor. */
  fixtures: z.array(z.object({ key: z.string().min(1), box: boxSchema })),
  /** A box with no geometry in it, which the camera's position never leaves. */
  freeAir: boxSchema,
  changes: z.array(changeSchema).min(1),
});

export type Payload = z.infer<typeof payloadSchema>;
export type Answer = z.infer<typeof answerSchema>;
export type AttemptState = z.infer<typeof attemptSchema>;
export type Content = z.infer<typeof contentSchema>;
export type Solution = z.infer<typeof solutionSchema>;
export type Difference = Solution[number];
export type Box = z.infer<typeof boxSchema>;
export type Point = z.infer<typeof pointSchema>;
export type Ray = z.infer<typeof raySchema>;
export type View = z.infer<typeof viewSchema>;
export type Camera = z.infer<typeof cameraSchema>;
export type Scene = z.infer<typeof sceneSchema>;
export type Viewpoint = Scene["viewpoints"][number];
export type Placement = z.infer<typeof placementSchema>;
export type Plan = z.infer<typeof planSchema>;
export type PlanChange = Plan["changes"][number];
