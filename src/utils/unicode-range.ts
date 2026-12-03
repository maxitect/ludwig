/** The inclusive code point spans of a CSS `unicode-range` as the browser reports it (`U+0-FF, U+131, U+4??`). */
export function parseUnicodeRange(value: string): [number, number][] {
  return value
    .split(",")
    .map((part) => part.trim().replace(/^U\+/i, ""))
    .filter(Boolean)
    .map((part) => {
      const [from, to = from] = part.split("-");
      return [parseInt(from.replace(/\?/g, "0"), 16), parseInt(to.replace(/\?/g, "F"), 16)];
    });
}

/** Whether a face with this `unicode-range` draws any of `text`; a face without one draws every character. */
export function rangeCovers(range: string, text: string) {
  const spans = parseUnicodeRange(range);
  if (spans.length === 0) return true;
  return Array.from(text).some((char) => {
    const code = char.codePointAt(0) ?? 0;
    return spans.some(([from, to]) => code >= from && code <= to);
  });
}
