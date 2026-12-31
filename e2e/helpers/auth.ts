import { type APIRequestContext, expect, type Page, test } from "@playwright/test";
import { E2E_EMAIL_DOMAIN } from "../../src/config/email";

export const PASSWORD = "correct-horse-battery";

const runId = Date.now().toString(36);
let counter = 0;

/** Accounts at the e2e domain are created verified and signed in on previews and in development. */
export const uniqueEmail = (flow: string) =>
  `e2e-${flow}-${runId}-${counter++}-${Math.random().toString(36).slice(2, 6)}@${E2E_EMAIL_DOMAIN}`;

/**
 * A request to the auth API. Each call comes from its own documentation-range address, so back-to-back runs don't share
 * the API's rate limits, and names the app as its origin, which the auth API requires of browser-like requests.
 */
async function authPost(request: APIRequestContext, baseURL: string, path: string, data: Record<string, string>) {
  const response = await request.post(`/api/auth/${path}`, {
    data,
    headers: {
      origin: new URL(baseURL).origin,
      "x-forwarded-for": `198.51.100.${Math.floor(Math.random() * 254) + 1}`,
    },
  });
  expect(response.ok(), await response.text()).toBe(true);
}

/** Creates a verified account through the auth API, without a session. */
export const createAccount = (request: APIRequestContext, baseURL: string, email: string, name = "E2E Tester") =>
  authPost(request, baseURL, "sign-up/email", { name, email, password: PASSWORD });

/** Signs the page's browser in as a new account and lands on `/`, as the form does, without filling it in. */
export async function signUp(page: Page, email: string, name?: string) {
  const baseURL = test.info().project.use.baseURL!;
  await createAccount(page.request, baseURL, email, name);
  await authPost(page.request, baseURL, "sign-in/email", { email, password: PASSWORD });
  // The next step brings its own page; a test that stays on this one waits for what it needs there.
  await page.goto("/", { waitUntil: "commit" });
}

/** For the specs where signing up is what is tested, or what follows it in the page: merging signed-out play. */
export async function signUpThroughForm(page: Page, email: string, name = "E2E Tester") {
  await page.goto("/sign-up");
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  // The account is made once the form moves on; what the next page draws is for the next step to wait for.
  await page.waitForURL((url) => !url.pathname.startsWith("/sign-up"), { waitUntil: "commit" });
}
