/** The exhibit label in metres: a manila card, torn across its foot, `length` from the tear's lowest point to its head. */
export const LABEL = { width: 0.1, length: 0.07, thickness: 0.0013 } as const;

/** Small, uneven and always the same: the tear's raggedness at `u`, about -1 to 1. */
const ragged = (u: number) => Math.sin(u * 23 + 1) * 0.45 + Math.sin(u * 57 + 2.2) * 0.33 + Math.sin(u * 131) * 0.22;

/**
 * The tear across the label's foot: how far up the card it runs at `u` across it (0 the left edge, 1 the right), in
 * metres. It wanders along the foot, then climbs and takes the right corner off.
 */
export function tornAt(u: number) {
  const climb = Math.max(0, (u - 0.5) / 0.5);
  return Math.max(0, 0.0022 + 0.0016 * ragged(u) + 0.021 * climb ** 1.7);
}
