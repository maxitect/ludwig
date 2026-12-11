import { SITE_URL } from "@/config/site";

/** The origin an email's links use. A preview's own origin is replaced by the production one, so no link in an email writes to a preview database. */
export const emailOrigin = (origin: string, vercelEnv: string | undefined) =>
  vercelEnv === "preview" ? SITE_URL : origin;
