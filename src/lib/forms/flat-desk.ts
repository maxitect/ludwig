import { createSelectSchema } from "drizzle-orm/zod";
import { userSettings } from "@/db/schema";

export const flatDeskSchema = createSelectSchema(userSettings).pick({
  flatDesk: true,
});
