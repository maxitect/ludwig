import type { Page } from "@playwright/test";

/**
 * Events are sent on production only, so the page is told it is production before the app starts. Returns the bodies
 * posted to `/api/events`, filled as they go.
 */
export async function analyticsOn(page: Page) {
  // An address of its own, so specs running side by side do not use up each other's share of the events limiter.
  await page.setExtraHTTPHeaders({ "x-forwarded-for": `2001:db8::${crypto.randomUUID().slice(0, 4)}` });
  await page.addInitScript(() => {
    const set = () => {
      document.documentElement.dataset.analytics = "on";
    };
    if (document.documentElement) set();
    else {
      new MutationObserver((_, observer) => {
        if (document.documentElement) {
          set();
          observer.disconnect();
        }
      }).observe(document, { childList: true });
    }
  });
  const posts: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/events") && request.method() === "POST") {
      posts.push(request.postData() ?? "");
    }
  });
  return posts;
}
