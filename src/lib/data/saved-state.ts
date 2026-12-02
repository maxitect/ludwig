import "server-only";
import { sql } from "drizzle-orm";
import { registry } from "@/puzzles/registry";

/** An attempt has saved state exactly when its type's `<type>_attempts` root row exists. */
export const attemptsWithSavedState = sql.join(
  Object.values(registry).map(
    ({ attemptRoot }) => sql`select ${attemptRoot.attemptId} from ${attemptRoot}`,
  ),
  sql` union all `,
);
