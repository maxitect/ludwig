import type { FullConfig } from "@playwright/test";

/** Refuses to run against a local server that would really send email: the feedback specs would reach the owner's inbox. */
export default async function globalSetup(config: FullConfig) {
  const { baseURL } = config.projects[0].use;
  if (!baseURL || !["localhost", "127.0.0.1"].includes(new URL(baseURL).hostname)) return;
  const answer = await fetch(new URL("/dev/email-delivery", baseURL)).then((response) => response.text());
  if (answer !== '{"action":"log"}') {
    throw new Error(`${baseURL} would send real email, or cannot say. Start it with an empty key: RESEND_API_KEY= pnpm start`);
  }
}
