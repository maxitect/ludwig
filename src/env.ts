import "server-only";
import { z } from "zod";
import { deskSeasonSchema } from "@/config/season";
import { airDateSchema } from "@/config/trail";

const envSchema = z
  .object({
    DATABASE_URL: z.string().min(1),
    DATABASE_URL_UNPOOLED: z.string().min(1),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url().optional(),
    CRON_SECRET: z.string().min(16).optional(),
    CRON_ON_PREVIEW: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    RESEND_API_KEY: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    EMAIL_FROM: z
      .string()
      .min(1)
      .default("Ludwig <auth@noreply.ludwigpuzzles.com>"),
    TRAIL_AIR_DATE: z
      .string()
      .optional()
      .transform((value) => value || undefined)
      .pipe(airDateSchema.optional()),
    DESK_SEASON: z
      .string()
      .optional()
      .transform((value) => value || undefined)
      .pipe(deskSeasonSchema.optional()),
    NODE_ENV: z.string().optional(),
    VERCEL_ENV: z.string().optional(),
    VERCEL_URL: z.string().optional(),
    VERCEL_BRANCH_URL: z.string().optional(),
    BLUESKY_HANDLE: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    BLUESKY_APP_PASSWORD: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    TRAIL_POSTS_DRY_RUN: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    VERCEL_ANALYTICS_TOKEN: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    GOOGLE_SITE_VERIFICATION: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    /** Production only; without it Sentry does not start, on the server or in the browser. */
    NEXT_PUBLIC_SENTRY_DSN: z
      .string()
      .optional()
      .transform((value) => value || undefined)
      .pipe(z.url().optional()),
    /** Read by `next.config.ts` at build time to upload source maps; never in a client bundle. */
    SENTRY_AUTH_TOKEN: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    SENTRY_ORG: z
      .string()
      .optional()
      .transform((value) => value || undefined),
    SENTRY_PROJECT: z
      .string()
      .optional()
      .transform((value) => value || undefined),
  })
  .refine((value) => value.BETTER_AUTH_URL || value.VERCEL_ENV === "preview", {
    path: ["BETTER_AUTH_URL"],
    message: "Required outside Vercel previews",
  });

export function parseEnv(source: Record<string, string | undefined>) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n  ");
    throw new Error(`Invalid environment variables:\n  ${issues}`);
  }
  return result.data;
}

export const env = parseEnv(process.env);
