/**
 * How a name is set on the nameplate: one line at the largest size up to `size` that fits `width`, while that is at
 * least `min`; otherwise two lines broken at the word break that lets them be largest (each line no taller than half
 * the plate); a name with no break shrinks on one line. `measure` is a line's width at size 1. Nothing is ever cut.
 */
export function plateLayout(
  name: string,
  measure: (line: string) => number,
  { width, height, size, min, leading }: { width: number; height: number; size: number; min: number; leading: number },
) {
  const text = name.trim().replace(/\s+/g, " ").toUpperCase();
  const one = { lines: [text], size: Math.min(size, height / leading, width / Math.max(measure(text), 1e-6)) };
  if (one.size >= min) return one;
  const words = text.split(" ");
  let best = one;
  for (let at = 1; at < words.length; at++) {
    const lines = [words.slice(0, at).join(" "), words.slice(at).join(" ")];
    const fitted = Math.min(size, height / (2 * leading), width / Math.max(...lines.map(measure)));
    if (fitted > best.size) best = { lines, size: fitted };
  }
  return best;
}
