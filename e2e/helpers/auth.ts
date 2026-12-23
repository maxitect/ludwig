import { type APIRequestContext, expect, type Page } from "@playwright/test";
import { E2E_EMAIL_DOMAIN } from "../../src/config/email";

export const PASSWORD = "correct-horse-battery";

const runId = Date.now().toString(36);
let counter = 0;

/** Accounts at the e2e domain are created verified and signed in on previews and in development. */
export const uniqueEmail = (flow: string) =>
  `e2e-${flow}-${runId}-${counter++}-${Math.random().toString(36).slice(2, 6)}@${E2E_EMAIL_DOMAIN}`;

export async function signUp(page: Page, email: string, name = "E2E Tester") {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-up"));
}

/**
 * Creates a verified account through the auth API, without a browser session or the page a sign-up lands on. Each call
 * comes from its own documentation-range address, so back-to-back runs don't share the API's sign-up rate limit, and
 * names the app as its origin, which the auth API requires of browser-like requests.
 */
export async function createAccount(
  request: APIRequestContext,
  baseURL: string,
  email: string,
  name = "E2E Tester",
) {
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name, email, password: PASSWORD },
    headers: {
      origin: new URL(baseURL).origin,
      "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 254) + 1}`,
    },
  });
  expect(response.ok(), await response.text()).toBe(true);
}
