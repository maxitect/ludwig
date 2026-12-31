import "server-only";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { db } from "@/db";
import { userSettings } from "@/db/schema";
import { auth } from "@/lib/auth";
import { findOutage } from "@/lib/data/database-down";
import type { SettingsInput } from "@/lib/forms/settings";

/** Reads the session from the current cookies, so a Server Action's re-render sees cookies it just set (e.g. the refreshed session cache after a name change). */
export async function getCurrentUser({ disableCookieCache = false } = {}) {
  await connection();
  const requestHeaders = new Headers(await headers());
  requestHeaders.set("cookie", (await cookies()).toString());
  const session = await auth.api
    .getSession({ headers: requestHeaders, query: { disableCookieCache } })
    .catch(async (error: unknown) => {
      // Thrown as the database's own error, so the page and Sentry know it for an outage.
      throw (await findOutage(error)) ?? error;
    });
  return session?.user ?? null;
}

/** Checks the session row, not the 5-minute cookie cache, so a session revoked by a password reset or change can't act. */
export async function requireUser() {
  const user = await getCurrentUser({ disableCookieCache: true });
  if (!user) throw new Error("Unauthorised");
  return user;
}

export async function isAdmin(userId: string) {
  const row = await db.query.admins.findFirst({
    where: { userId },
    columns: { userId: true },
  });
  return row !== undefined;
}

/** `requireUser()`, then the `admins` row: removing the row ends access on the next request. Runs once per request. */
export const requireAdmin = cache(async () => {
  const user = await requireUser();
  if (!(await isAdmin(user.id))) throw new Error("Forbidden");
  return user;
});

export async function getUserSettings(userId: string) {
  const settings = await db.query.userSettings.findFirst({
    where: { userId },
    columns: {
      theme: true,
      chessNotation: true,
      reduceMotion: true,
      flatDesk: true,
      notifyDigest: true,
      notifyStreak: true,
    },
  });
  return (
    settings ?? {
      theme: "system" as const,
      chessNotation: "algebraic" as const,
      reduceMotion: false,
      flatDesk: null,
      notifyDigest: false,
      notifyStreak: false,
    }
  );
}

export async function setUserTheme(
  userId: string,
  theme: (typeof userSettings.$inferInsert)["theme"],
) {
  await db
    .insert(userSettings)
    .values({ userId, theme })
    .onConflictDoUpdate({ target: userSettings.userId, set: { theme } });
}

export async function getUserChessNotation(userId: string) {
  const settings = await db.query.userSettings.findFirst({
    where: { userId },
    columns: { chessNotation: true },
  });
  return settings?.chessNotation ?? "algebraic";
}

/** Whether the player has the morning email on. */
export async function getUserNotifyDigest(userId: string) {
  const settings = await db.query.userSettings.findFirst({
    where: { userId },
    columns: { notifyDigest: true },
  });
  return settings?.notifyDigest ?? false;
}

export async function setUserChessNotation(
  userId: string,
  chessNotation: (typeof userSettings.$inferInsert)["chessNotation"],
) {
  await db
    .insert(userSettings)
    .values({ userId, chessNotation })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: { chessNotation },
    });
}

export async function setUserFlatDesk(userId: string, flatDesk: boolean | null) {
  await db
    .insert(userSettings)
    .values({ userId, flatDesk })
    .onConflictDoUpdate({ target: userSettings.userId, set: { flatDesk } });
}

export async function updateUserSettings({ name, ...settings }: SettingsInput) {
  const user = await requireUser();
  await db
    .insert(userSettings)
    .values({ userId: user.id, ...settings })
    .onConflictDoUpdate({ target: userSettings.userId, set: settings });
  await auth.api.updateUser({ headers: await headers(), body: { name } });
}
