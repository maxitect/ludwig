import "server-only";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getCurrentUser, isAdmin } from "@/lib/data/user";

/** Session row, then `admins` row, once per request. A non-admin gets the not-found page, title included. */
export const admitOrNotFound = cache(async () => {
  const user = await getCurrentUser({ disableCookieCache: true });
  if (!user || !(await isAdmin(user.id))) notFound();
});

/** The same title for every admin page, so no record's name is in a title; a non-admin gets the not-found title. */
export async function adminMetadata(): Promise<Metadata> {
  await admitOrNotFound();
  return { title: "Admin", robots: { index: false, follow: false } };
}
