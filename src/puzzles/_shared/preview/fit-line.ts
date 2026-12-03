const ELLIPSIS = "…";

const advances = (groups: readonly (readonly [number, string])[]) =>
  new Map(groups.flatMap(([width, chars]) => Array.from(chars, (char) => [char, width] as const)));

/**
 * Glyph advances in em, measured from the house fonts and rounded up to 0.05: `regular` and `bold` are Jost 400 and
 * 700, `display` is Josefin Sans 700. A character missing from a table counts as the widest glyph.
 */
const ADVANCES = {
  regular: advances([
    [0.25, "-IJjlt"],
    [0.3, " !'.:[]fi|"],
    [0.35, "(),;r{}"],
    [0.4, "`s"],
    [0.45, "1Lkvxy"],
    [0.5, '"FT_acz'],
    [0.55, "378/EPSZ\\^ehnou"],
    [0.6, "024569$*?BKRXYbdgpq~"],
    [0.65, "#+<=>U"],
    [0.7, "&ACDVw"],
    [0.75, "%H"],
    [0.8, "@GNOQm"],
    [0.85, "M"],
    [0.9, "…"],
    [1, "W"],
  ]),
  bold: advances([
    [0.25, "-"],
    [0.3, " ijl"],
    [0.35, "!'(),.:IJft|"],
    [0.4, ";[]`{}"],
    [0.45, "r"],
    [0.5, "cs"],
    [0.55, '1"FL\\^_avxyz'],
    [0.6, "7*ETehknou~"],
    [0.65, "358$/<=>?PRSZbdgpq"],
    [0.7, "02469#+BCKUXY"],
    [0.75, "&ADV"],
    [0.8, "@HNw"],
    [0.85, "GOm"],
    [0.9, "MQ"],
    [0.95, "%…"],
    [1.1, "W"],
  ]),
  display: advances([
    [0.2, "!'.:"],
    [0.25, ",;"],
    [0.3, "ijl"],
    [0.35, "1 *-I`|"],
    [0.4, '"J[]t{}'],
    [0.45, "()/\\frs~"],
    [0.5, "7?^c"],
    [0.55, "34589+ekvxyz…"],
    [0.6, "26#$<>FSThnou"],
    [0.65, "0BLP_abdgpq"],
    [0.7, "ACEKRw"],
    [0.75, "&=VXYZ"],
    [0.8, "DGU"],
    [0.85, "%HNO"],
    [0.9, "Qm"],
    [0.95, "M"],
    [1.05, "W"],
    [1.1, "@"],
  ]),
};

export type Face = keyof typeof ADVANCES;

const advance = (char: string, face: Face) => ADVANCES[face].get(char) ?? 1.1;

/** The width of `text` in em when set in `face`. */
export function lineWidth(text: string, face: Face) {
  return Array.from(text).reduce((sum, char) => sum + advance(char, face), 0);
}

/**
 * `text` cut to fit `room` em with an ellipsis, at the last word break when that keeps at least half the line,
 * so a preview line ends on whole words rather than running past the sheet's edge.
 */
export function fitLine(text: string, room: number, face: Face) {
  if (lineWidth(text, face) <= room) return text;
  const chars = Array.from(text);
  let end = 0;
  for (let width = advance(ELLIPSIS, face); end < chars.length && width + advance(chars[end], face) <= room; end++) {
    width += advance(chars[end], face);
  }
  const cut = chars.slice(0, end).join("");
  const space = cut.lastIndexOf(" ");
  const kept = space >= cut.length / 2 ? cut.slice(0, space) : cut;
  return `${kept.replace(/[\s,;:.]+$/, "")}${ELLIPSIS}`;
}
