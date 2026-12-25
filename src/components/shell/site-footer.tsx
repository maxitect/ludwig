import Link from "next/link";
import { BLUESKY_URL } from "@/config/about";
import { COOKIES_PATH, PRIVACY_PATH } from "@/config/analytics";
import { FEEDBACK_PATH } from "@/config/feedback";
import { CookieSettingsButton } from "./cookie-settings-button";
import { InstallFooterItem } from "./install-offer";

export function SiteFooter() {
  return (
    <footer className="print:hidden group-has-[[data-footer-pending]]/body:[@media(scripting:enabled)]:invisible group-has-[[data-solve-page]]/body:touch:hidden md:group-has-[[data-solve-layout=stage]_[data-solve-mode]:not([data-solved])]/body:hidden mt-auto flex flex-col gap-2 border-t-2 border-border px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sm">
      <p>Unofficial fan site, not affiliated with the BBC.</p>
      <div className="flex flex-wrap gap-x-6">
        <Link href="/about" prefetch={false} className="underline underline-offset-4">
          About and credits
        </Link>
        <Link href="/ludwig-puzzles" prefetch={false} className="underline underline-offset-4">
          Ludwig puzzles
        </Link>
        <Link href="/print" prefetch={false} className="underline underline-offset-4">
          Print
        </Link>
        <Link href={PRIVACY_PATH} prefetch={false} className="underline underline-offset-4">
          Privacy
        </Link>
        <Link href={COOKIES_PATH} prefetch={false} className="underline underline-offset-4">
          Cookies
        </Link>
        <CookieSettingsButton />
        <Link href={FEEDBACK_PATH} prefetch={false} className="underline underline-offset-4">
          Feedback
        </Link>
        <a href={BLUESKY_URL} target="_blank" rel="me noopener" className="underline underline-offset-4">
          Bluesky
        </a>
        <InstallFooterItem />
      </div>
    </footer>
  );
}
