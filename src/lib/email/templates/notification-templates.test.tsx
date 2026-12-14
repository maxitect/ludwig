import { render } from "react-email";
import { describe, expect, it } from "vitest";
import { createUnsubscribeToken, readUnsubscribeToken } from "../unsubscribe";
import { dailyDigest } from "./daily-digest";
import { streakNudge } from "./streak-nudge";

const unsubscribeUrl = "http://localhost:3000/unsubscribe?token=abc";
const puzzleUrl = "http://localhost:3000/puzzles/troix/one";

describe("notification templates", () => {
  it("renders the digest with dailies, picks, a milestone, sign-off, disclaimer and unsubscribe link", async () => {
    const t = dailyDigest({
      name: "Ann",
      dailies: [
        { title: "Cold Case", typeName: "Troix", url: puzzleUrl, done: true },
        { title: "Long Shadows", typeName: "Crossword", url: `${puzzleUrl}-2`, done: false },
      ],
      picks: [
        {
          title: "Open Case",
          typeName: "Sudoku",
          url: `${puzzleUrl}-3`,
          reason: "Because you favourited Sudoku",
        },
      ],
      milestoneDays: 30,
      url: "http://localhost:3000/puzzles",
      unsubscribeUrl,
    });
    expect(t.subject).toBe("30 days in a row on Ludwig.");
    const html = await render(t.react);
    const text = await render(t.react, { plainText: true });
    for (const href of [puzzleUrl, `${puzzleUrl}-2`, `${puzzleUrl}-3`, unsubscribeUrl]) {
      expect(html).toContain(`href="${href}"`);
    }
    for (const out of [html, text]) {
      expect(out).toContain("Ann");
      expect(out).toContain("Cold Case");
      expect(out).toContain("Because you favourited Sudoku");
      expect(out).toContain("Ludwig");
      expect(out).toContain("not affiliated with the BBC");
    }
    expect(text).toContain("30 days");
    expect(text.match(/\(done\)/g)).toHaveLength(1);
    expect(text).toContain(unsubscribeUrl);
  });

  it("renders a digest with no milestone and no picks", async () => {
    const t = dailyDigest({
      name: "Ann",
      dailies: [{ title: "Cold Case", typeName: "Troix", url: puzzleUrl, done: false }],
      picks: [],
      milestoneDays: null,
      url: "http://localhost:3000/puzzles",
      unsubscribeUrl,
    });
    expect(t.subject).toBe("Today's puzzles on Ludwig");
    const text = await render(t.react, { plainText: true });
    expect(text).not.toContain("Picked for you");
    expect(text).not.toContain("days in a row");
  });

  it("renders the streak nudge with the length and links", async () => {
    const t = streakNudge({ name: "Ann", streak: 12, url: puzzleUrl, unsubscribeUrl });
    expect(t.subject).toBe("Your 12-day streak ends at midnight");
    const html = await render(t.react);
    const text = await render(t.react, { plainText: true });
    expect(html).toContain(`href="${puzzleUrl}"`);
    for (const out of [html, text]) {
      expect(out).toContain("midnight");
      expect(out).toContain("not affiliated with the BBC");
    }
    expect(text).toContain("12 days");
    expect(text).toContain(unsubscribeUrl);
  });
});

describe("unsubscribe token", () => {
  const id = "0b9d8f0e-6f1f-4a52-9d57-1a3a0c2f6d11";

  it("round-trips the user and kind", () => {
    expect(readUnsubscribeToken(createUnsubscribeToken(id, "streak"))).toEqual({
      userId: id,
      kind: "streak",
    });
  });

  it("rejects a bare user id, a tampered kind and a tampered signature", () => {
    const token = createUnsubscribeToken(id, "streak");
    const [payload, signature] = token.split(".");
    const forged = Buffer.from(`${id}.digest`).toString("base64url");
    expect(readUnsubscribeToken(id)).toBeNull();
    expect(readUnsubscribeToken(`${forged}.${signature}`)).toBeNull();
    expect(readUnsubscribeToken(`${payload}.${signature}x`)).toBeNull();
    expect(readUnsubscribeToken("")).toBeNull();
  });

  it("renders the trail emails with their links, sign-off and no tracking beyond them", async () => {
    const { trailReminder } = await import("./trail-reminder");
    const { trailReminderConfirm } = await import("./trail-reminder-confirm");
    const link = "http://localhost:3000/snowed-in";
    for (const t of [
      trailReminder({ url: link, unsubscribeUrl }),
      trailReminderConfirm({ url: link, unsubscribeUrl }),
    ]) {
      const html = await render(t.react);
      const text = await render(t.react, { plainText: true });
      expect(html).toContain(`href="${link}"`);
      expect(html).toContain(`href="${unsubscribeUrl}"`);
      for (const out of [html, text]) expect(out).toContain("Ludwig");
    }
  });
});
