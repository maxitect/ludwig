/**
 * Everything the site keeps in a visitor's browser, as the /cookies page lists it. `browser-storage.test.ts` fails
 * when source code touches a cookie or storage API in a file no entry names, or when an entry's key is no longer in
 * its source. Cookie names are the production ones: over http Better Auth drops the `__Secure-` prefix.
 */
export type BrowserStorageItem = {
  name: string;
  store: "cookie" | "local storage" | "session storage" | "service worker cache";
  group: "consent" | "necessary" | "preference";
  does: string;
  lifetime: string;
  setWhen: string;
  /** Files that read or write it. */
  sources: string[];
  /** A string that must appear in one of `sources`, so a renamed key fails the test. */
  match: string;
  /** The key argument of each `setItem` or `document.cookie =` write to it in `sources`, as the code spells it. */
  keys: string[];
};

export const BROWSER_STORAGE: BrowserStorageItem[] = [
  {
    name: "ludwig_vid",
    store: "cookie",
    group: "consent",
    does: "Holds a random ID. It ties the link you arrived by to the puzzles you then start and solve, so I can see which links bring people who play. Never linked to an account, never sent to anyone else.",
    lifetime: "13 months",
    setWhen: "Only if you press Accept",
    sources: ["src/utils/consent.ts"],
    match: "VISITOR_COOKIE",
    keys: ["VISITOR_COOKIE"],
  },
  {
    name: "ludwig:landing:…",
    store: "session storage",
    group: "consent",
    does: "Notes that your arrival by a tagged link has been counted, so reloading the page does not count it twice.",
    lifetime: "Until you close the tab",
    setWhen: "Only after Accept, and only if you arrived by a tagged link",
    sources: ["src/utils/analytics-client.ts"],
    match: "ludwig:landing:",
    keys: ["landingKey(landing)"],
  },
  {
    name: "ludwig_consent",
    store: "cookie",
    group: "necessary",
    does: "Remembers whether you pressed Accept or Reject, and for which version of the notice, so you are not asked on every page.",
    lifetime: "1 year",
    setWhen: "When you press Accept or Reject",
    sources: ["src/utils/consent.ts"],
    match: "CONSENT_COOKIE",
    keys: ["CONSENT_COOKIE"],
  },
  {
    name: "__Secure-better-auth.session_token",
    store: "cookie",
    group: "necessary",
    does: "Keeps you signed in. Scripts on the page cannot read it.",
    lifetime: "30 days, restarted as you keep visiting",
    setWhen: "When you sign in",
    sources: ["src/lib/auth.ts"],
    match: "expiresIn: 60 * 60 * 24 * 30",
    keys: [],
  },
  {
    name: "__Secure-better-auth.session_data",
    store: "cookie",
    group: "necessary",
    does: "A short-lived signed copy of your session and your name and email, so the site need not ask the database on every page. Scripts on the page cannot read it.",
    lifetime: "5 minutes, renewed while you are signed in",
    setWhen: "When you sign in",
    sources: ["src/lib/auth.ts"],
    match: "cookieCache: { enabled: true, maxAge: 300 }",
    keys: [],
  },
  {
    name: "ludwig:progress:<puzzle>",
    store: "local storage",
    group: "necessary",
    does: "Your progress on one puzzle while signed out: what you have entered, when you started, and when and how fast you finished. One entry per puzzle. It stays on your device and is not sent to the server.",
    lifetime: "Until you clear it, or sign in, when it moves into your account",
    setWhen: "When you start a puzzle signed out",
    sources: ["src/utils/local-progress.ts"],
    match: "ludwig:progress:",
    keys: ["PREFIX + puzzleId"],
  },
  {
    name: "ludwig:quick-play:offered, ludwig:quick-play:kind",
    store: "session storage",
    group: "necessary",
    does: "Which puzzles quick play has already offered you in this tab, and the kind you asked for, so it does not offer the same one twice.",
    lifetime: "Until you close the tab",
    setWhen: "When you use quick play",
    sources: ["src/utils/quick-play-session.ts"],
    match: "ludwig:quick-play:offered",
    keys: ["OFFERED_KEY", "KIND_KEY"],
  },
  {
    name: "ludwig:launch-origin",
    store: "session storage",
    group: "necessary",
    does: "The page you opened a puzzle from, so the Back link returns you there.",
    lifetime: "Until you close the tab",
    setWhen: "As you move around the site",
    sources: ["src/utils/launch-origin.ts"],
    match: "ludwig:launch-origin",
    keys: ["ORIGIN_KEY"],
  },
  {
    name: "Offline copy",
    store: "service worker cache",
    group: "necessary",
    does: "Copies of the site's own files, the offline page and up to 64 public pages as a signed-out visitor sees them, so the site loads faster and shows something when you have no connection. It holds nothing about you.",
    lifetime: "Replaced each time the site is updated",
    setWhen: "On your first visit, in browsers that support it",
    sources: ["src/app/sw.ts"],
    match: "caches.delete",
    keys: [],
  },
  {
    name: "theme",
    store: "local storage",
    group: "preference",
    does: "Your choice of Paper, Ink or System, signed out.",
    lifetime: "Until you clear it",
    setWhen: "When you pick a theme signed out",
    sources: ["src/components/shell/theme-radio-group.tsx", "src/utils/theme.ts"],
    match: "localStorage.setItem(THEME_KEY",
    keys: ["THEME_KEY"],
  },
  {
    name: "theme",
    store: "cookie",
    group: "preference",
    does: "The theme saved on your account, copied to a cookie so the page is drawn in the right colours from the first instant. It holds Paper, Ink or System.",
    lifetime: "1 year, renewed on each visit while you are signed in. Removed when you sign out",
    setWhen: "On every page while you are signed in",
    sources: ["src/utils/theme.ts"],
    match: "max-age=${theme ? 31536000 : 0}",
    keys: ["THEME_KEY"],
  },
  {
    name: "reduce-motion",
    store: "cookie",
    group: "preference",
    does: "Your account's reduced-motion setting, so nothing moves before the page has loaded it.",
    lifetime: "1 year. Removed when you turn the setting off or sign out",
    setWhen: "While you are signed in with reduced motion on",
    sources: ["src/utils/reduce-motion.ts"],
    match: "max-age=${reduceMotion ? 31536000 : 0}",
    keys: ["REDUCE_MOTION_KEY"],
  },
  {
    name: "chess-notation",
    store: "local storage",
    group: "preference",
    does: "Algebraic or descriptive notation, signed out.",
    lifetime: "Until you clear it",
    setWhen: "When you switch notation signed out",
    sources: ["src/puzzles/_shared/chess-board/notation-toggle.tsx"],
    match: '"chess-notation"',
    keys: ["STORAGE_KEY"],
  },
  {
    name: "ludwig:device-keyboard",
    store: "local storage",
    group: "preference",
    does: "That you prefer your device's own keyboard to the on-screen pad.",
    lifetime: "Until you switch it off or clear it",
    setWhen: "When you switch it on in a puzzle's menu",
    sources: ["src/puzzles/_shared/puzzle-keyboard/keyboard-store.ts"],
    match: "ludwig:device-keyboard",
    keys: ["DEVICE_KEYBOARD_KEY"],
  },
  {
    name: "gears-state-table",
    store: "local storage",
    group: "preference",
    does: "Whether the state table in the Gear Puzzle is open.",
    lifetime: "Until you clear it",
    setWhen: "When you open or close the table",
    sources: ["src/puzzles/gears/state-table.tsx"],
    match: '"gears-state-table"',
    keys: ["STORAGE_KEY"],
  },
  {
    name: "install-hint-dismissed",
    store: "local storage",
    group: "preference",
    does: "That you closed the \"Add to Home Screen\" hint, so it stays closed.",
    lifetime: "Until you clear it",
    setWhen: "When you close the hint (iPhone and iPad only)",
    sources: ["src/components/shell/install-hint.tsx"],
    match: '"install-hint-dismissed"',
    keys: ["DISMISSED_KEY"],
  },
  {
    name: "ludwig:snowed-in-open",
    store: "session storage",
    group: "preference",
    does: "That you have already opened the Snowed-In case file in this tab, so it is not tied shut again.",
    lifetime: "Until you close the tab",
    setWhen: "When you open the case file",
    sources: ["src/utils/case-file-open.ts"],
    match: "ludwig:snowed-in-open",
    keys: ["CASE_OPEN_KEY"],
  },
];

/** Source files that name a storage API only to read a cookie Better Auth set, or in a comment: they add nothing to the list. */
export const STORAGE_READERS = [
  "src/lib/data/user.ts",
  "src/lib/actions/auth.ts",
];
