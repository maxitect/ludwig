"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { stopEmail } from "@/lib/email/stop-email";

const unsubscribeSchema = z.object({ token: z.string() });

/** The signed token is the credential, so this works signed out. A deleted user gets the same answer as a live one. */
export async function unsubscribe(formData: FormData) {
  const parsed = unsubscribeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success || !(await stopEmail(parsed.data.token))) redirect("/unsubscribe");
  redirect("/unsubscribed");
}
