import { reportBrowserError } from "@/lib/sentry/browser";

window.addEventListener("error", ({ error }) => {
  if (error) reportBrowserError(error);
});
window.addEventListener("unhandledrejection", ({ reason }) => {
  reportBrowserError(reason);
});
