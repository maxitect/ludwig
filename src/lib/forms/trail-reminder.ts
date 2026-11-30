import { createInsertSchema } from "drizzle-orm/zod";
import { z } from "zod";
import { trailReminders } from "@/db/schema";

export const trailReminderSchema = createInsertSchema(trailReminders, {
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "Enter a valid email address.")
    .pipe(z.email("Enter a valid email address.")),
}).pick({ email: true });
