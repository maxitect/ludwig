import Link from "next/link";
import { CookieSettingsButton } from "./cookie-settings-button";

export function SiteFooter() {
  return (
    <footer className="group-has-[[data-footer-pending]]/body:[@media(scripting:enabled)]:invisible group-has-[[data-solve-page]]/body:touch:hidden mt-auto flex flex-col gap-2 border-t-2 border-border px-4 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-sm">
      <p>Unofficial fan site, not affiliated with the BBC.</p>
      <p>
        <Link href="/about" prefetch={false} className="underline underline-offset-4">
          About and credits
        </Link>
      </p>
      <p>
        <CookieSettingsButton />
      </p>
    </footer>
  );
}
