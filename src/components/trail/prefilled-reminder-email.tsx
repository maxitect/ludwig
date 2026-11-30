import { PrefillReminderEmail } from "@/components/trail/prefill-reminder-email";
import { getCurrentUser } from "@/lib/data/user";

/** Reads the session, so it sits behind a Suspense boundary and the teaser's cached shell stays the same for everyone. */
export async function PrefilledReminderEmail() {
  const user = await getCurrentUser();
  return user ? <PrefillReminderEmail email={user.email} /> : null;
}
