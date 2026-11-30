export const navLinks = [
  { href: "/puzzles", label: "Collection" },
  { href: "/reverse-chess", label: "Reverse Chess" },
  { href: "/gears", label: "Gears" },
  { href: "/this-week", label: "This Week" },
  { href: "/casebook", label: "Casebook" },
] as const;

/** Added after the others while the Christmas trail is announced (T187). */
export const trailNavLink = { href: "/snowed-in", label: "Snowed In" } as const;

export type NavLink = (typeof navLinks)[number] | typeof trailNavLink;
