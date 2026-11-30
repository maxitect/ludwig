import { ReminderForm } from "@/components/trail/reminder-form";
import { getCurrentUser } from "@/lib/data/user";

/** Reads the session, so it sits behind a Suspense boundary and the teaser's cached shell stays the same for everyone. */
export async function PrefilledReminderForm() {
  const user = await getCurrentUser();
  return <ReminderForm defaultEmail={user?.email} />;
}
