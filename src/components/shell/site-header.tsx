import Link from "next/link";
import { Suspense } from "react";
import { UserSlot } from "@/components/auth/user-slot";
import { type bulletHoleLink, Walker, Wordmark } from "@/components/brand";
import { navLinks, trailNavLink } from "@/config/nav";
import { isTrailTeaserOpen } from "@/lib/data/trail";
import { buttonVariants } from "@/components/ui/button";
import { MobileNav } from "./mobile-nav";
import { OptionalPart } from "./optional-part";

export async function SiteHeader({
  collectionLink,
}: {
  collectionLink?: typeof bulletHoleLink;
}) {
  const links = (await isTrailTeaserOpen())
    ? [...navLinks, trailNavLink]
    : navLinks;
  return (
    <header
      data-site-header
      className="sticky top-0 z-40 bg-background group-has-[[data-solve-page]]/body:touch:hidden flex items-center gap-4 max-sm:gap-2 border-b-2 border-border pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-3 pl-[max(1rem,env(safe-area-inset-left))] lg:gap-6"
    >
      <Link href="/" prefetch={false} aria-label="Ludwig, home" className="w-24 shrink-0">
        <Wordmark />
      </Link>
      <nav aria-label="Primary" className="hidden flex-1 gap-5 lg:flex">
        {links.map(({ href, label }) => (
          <Link
            key={href}
            prefetch={false}
            {...(href === "/puzzles" ? collectionLink : undefined)}
            href={href}
            className="font-display text-sm font-semibold tracking-[0.04em] uppercase underline-offset-4 hover:underline"
          >
            {label}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-3 max-sm:gap-2 lg:ml-0">
        <Link
          href="/play"
          prefetch={false}
          className={buttonVariants({ size: "sm" })}
        >
          Play
        </Link>
        <div className="flex min-w-28 items-center justify-end self-stretch touch:min-h-11">
          <OptionalPart>
            <Suspense fallback={<Walker className="h-8! w-28!" />}>
              <UserSlot />
            </Suspense>
          </OptionalPart>
        </div>
        <MobileNav
          links={links}
          collectionLink={collectionLink}
        />
      </div>
    </header>
  );
}
