const degrees = (value: number) => (value * Math.PI) / 180;

/**
 * How a jammed drawer sits, from square and shut: rolled so its inner end hangs low, turned so that end stands
 * proudest (its middle `out` from the case), and dropped until its high corner is `clear` of where it would sit shut. The
 * low end is proud by more than the front's thickness, so it overhangs the rail below it rather than passing through it,
 * and the high end by enough that the front's shadow covers that rail whole: a shadow edge running so nearly along the
 * shadow map's rows breaks into steps.
 */
export const JAM_SIT = { roll: degrees(1.8), yaw: degrees(2.1), out: 0.019, clear: 0.0024 } as const;

/** By pull: how far the drawer comes before it catches, and how far out each one leaves it, in metres. */
const CATCH = [0.03, 0.05, 0.074] as const;
const LEFT = [0, 0.007, 0.016, 0.027] as const;

/**
 * How much of the label shows, along the paper from the gap, before any pull and after each: its blank torn foot, a row of
 * its letters, both, and the last frees it whole.
 */
export const LABEL_OUT = [0.022, 0.032, 0.043, 0.063] as const;

/** Seconds: the haul until it catches, and the spring back and swing after it. */
const HAUL = 0.24;
export const PULL_SECONDS = 1.1;

/** While hauled, the stuck end lags the free one by this much more turn, and the low end is lifted; the catch drops and knocks it. */
const RACK = degrees(2.6);
const LIFT = degrees(0.7);
const KNOCK = degrees(0.6);
/** How far the freed label swings off the front as it drops. */
const SWING = degrees(34);

export type JamPose = { slide: number; rack: number; knock: number; label: number; swing: number };

export const jamRest = (pulls: number, into: JamPose = { slide: 0, rack: 0, knock: 0, label: 0, swing: 0 }): JamPose => {
  into.slide = LEFT[pulls];
  into.rack = 0;
  into.knock = 0;
  into.label = LABEL_OUT[pulls];
  into.swing = 0;
  return into;
};

/**
 * The drawer `t` seconds into pull number `pull` (1 the first), begun with it standing at `from`, at rest or still
 * moving from the pull before, written into `into`. It breaks loose slowly, runs, stops dead where it catches with a knock, and springs part
 * of the way back; the paper comes with it, and on the last pull slips free and drops. False once at rest.
 */
export function jamAt(pull: number, t: number, from: JamPose, into: JamPose) {
  if (pull < 1 || t >= PULL_SECONDS) {
    jamRest(pull, into);
    return false;
  }
  const reach = CATCH[pull - 1];
  const rest = LEFT[pull];
  const showing = LABEL_OUT[pull];
  const { slide, label } = from;
  const freed = pull === CATCH.length && label < showing;
  if (t < HAUL) {
    const u = Math.max(0, t / HAUL);
    const run = u ** 2.4;
    into.slide = slide + (reach - slide) * run;
    into.rack = from.rack + (RACK - from.rack) * run;
    into.knock = from.knock + (LIFT - from.knock) * run;
    into.label = label + (showing - label) * (freed ? 0.3 : 1) * run;
    into.swing = from.swing * (1 - run);
    return true;
  }
  const since = t - HAUL;
  const fade = 1 - since / (PULL_SECONDS - HAUL);
  const spring = Math.exp(-11 * since) * Math.cos(9 * since) * fade;
  into.slide = rest + (reach - rest) * spring;
  into.rack = RACK * spring;
  into.knock = LIFT * Math.exp(-22 * since) * fade - KNOCK * Math.sin(62 * since) * Math.exp(-13 * since) * fade;
  if (freed) {
    const drop = Math.min(1, since / 0.26) ** 2;
    into.label = label + (showing - label) * (0.3 + 0.7 * drop);
  } else into.label = showing;
  into.swing = (pull === CATCH.length ? SWING * (freed ? 1 : 0.4) : 0) * Math.sin(13 * since) * Math.exp(-5 * since) * fade;
  return true;
}
