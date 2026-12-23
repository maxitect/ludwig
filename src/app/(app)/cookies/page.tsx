import type { Metadata } from "next";
import Link from "next/link";
import { Credit } from "@/components/brand";
import {
  ProsePage,
  ProseSection,
  ProseTable,
  proseLink,
} from "@/components/shell/prose-page";
import { CONTACT_EMAIL } from "@/config/about";
import {
  BROWSER_STORAGE,
  type BrowserStorageItem,
} from "@/config/browser-storage";
import { fanSiteDescription } from "@/config/site";

export const metadata: Metadata = {
  title: "Cookies",
  description: fanSiteDescription(
    "Every cookie and piece of browser storage the site uses, what each is for, how long it lasts and which need your consent.",
  ),
  alternates: { canonical: "/cookies" },
};

const LAST_UPDATED = "23 December 2026";

function Table({
  caption,
  items,
}: {
  caption: string;
  items: BrowserStorageItem[];
}) {
  return (
    <>
      <ul aria-label={caption} className="flex list-none flex-col gap-3 p-0 sm:hidden">
        {items.map((item) => (
          <li
            key={`${item.store}-${item.name}`}
            className="flex flex-col gap-1 border-2 border-border bg-card p-3 text-sm text-card-foreground"
          >
            <p className="m-0">
              <code className="break-words">{item.name}</code>{" "}
              <span className="text-muted-foreground">({item.store})</span>
            </p>
            <p className="m-0">{item.does}</p>
            <p className="m-0">
              <strong>How long:</strong> {item.lifetime}
            </p>
            <p className="m-0">
              <strong>Set when:</strong> {item.setWhen}
            </p>
          </li>
        ))}
      </ul>
      <div className="hidden sm:block">
        <ProseTable
          caption={caption}
          head={["Name", "What it does", "How long", "Set when"]}
        >
          {items.map((item) => (
            <tr key={`${item.store}-${item.name}`}>
              <th scope="row" className="font-normal">
                <code className="break-words">{item.name}</code>
                <br />
                <span className="text-muted-foreground">({item.store})</span>
              </th>
              <td>{item.does}</td>
              <td>{item.lifetime}</td>
              <td>{item.setWhen}</td>
            </tr>
          ))}
        </ProseTable>
      </div>
    </>
  );
}

const of = (group: BrowserStorageItem["group"]) =>
  BROWSER_STORAGE.filter((item) => item.group === group);

export default function CookiesPage() {
  return (
    <ProsePage>
      <Credit level={1} top="What the site keeps in your browser" bottom="Cookies" />
      <p className="text-sm">Last updated: {LAST_UPDATED}</p>
      <p>
        This page lists everything the site stores in your browser: the
        cookies, and the other kinds of browser storage that work in a
        similar way. The law treats them alike, so they are all here.
      </p>
      <p>
        One kind needs your permission. The rest are either needed for the
        site to do what you asked, or remember how you like the site to look
        and behave. What the site keeps on its own servers is on the{" "}
        <Link href="/privacy" className={proseLink}>
          Privacy
        </Link>{" "}
        page.
      </p>

      <ProseSection title="The one that needs your consent">
        <Table caption="Storage that needs consent" items={of("consent")} />
        <p>
          Press Reject and neither is set. Rejecting later deletes the cookie
          at once, and the tab marks go when you close the tab. The site works
          the same either way. A cookie set under an earlier version of the
          notice stays unused until you answer the new one: Accept keeps it,
          Reject deletes it.
        </p>
        <p>
          With the visitor cookie, the site also records which of its pages
          you visited and the website you came from (its name only). The
          pages wait in your tab&apos;s session storage until you leave, and are
          then sent together. Reject deletes them. The{" "}
          <Link href="/privacy" className={proseLink}>
            Privacy
          </Link>{" "}
          page says more.
        </p>
      </ProseSection>

      <ProseSection title="Needed for the site to work">
        <p>
          These are set without asking, because the site cannot do what you
          asked without them. The law calls this &ldquo;strictly
          necessary&rdquo; and exempts it from consent. The sign-in cookies
          appear only if you sign in.
        </p>
        <Table caption="Strictly necessary storage" items={of("necessary")} />
        <p>
          Your host, Vercel, may also show a &ldquo;Vercel Security
          Checkpoint&rdquo; screen before a page, to check that a visit comes
          from a real browser. If you pass it, Vercel stores a short-lived
          pass in your browser, which Vercel says lasts an hour. The site&apos;s
          own code does not set or read it, and it only appears if you are shown
          the checkpoint.
        </p>
      </ProseSection>

      <ProseSection title="How you like the site to look and behave">
        <p>
          These remember a choice you made. They need no consent either: the
          law exempts storage whose only purpose is to adapt how a site looks
          or works to your preference. They are never used for anything else.
          Signed in, your theme and motion settings live on your account, and
          the two cookies go when you sign out.
        </p>
        <Table caption="Preference storage" items={of("preference")} />
      </ProseSection>

      <ProseSection title="What sets no cookie">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            Vercel Web Analytics and Speed Insights, which count page views and
            time page loads, store nothing in your browser.
          </li>
          <li>
            Play events sent without the visitor cookie store nothing in your
            browser. Nor do the ones for an offer to install the site, an
            opened install prompt or steps, a reported install and an opening of
            the installed app, which carry the cookie&apos;s ID only if you
            accepted it, or the ones for the lines suggesting an account or the
            morning email, which never carry it. Each event also notes whether
            the site was running as an installed app.
          </li>
          <li>Fonts are served by the site itself, not fetched from Google or anyone else.</li>
          <li>There are no advertising cookies and no social media buttons that track you.</li>
        </ul>
      </ProseSection>

      <ProseSection title="Changing your choice">
        <p>
          Press <strong>Cookie settings</strong> in the footer of any page.
          You can <strong>Accept</strong> or <strong>Reject</strong> the
          visitor cookie as many times as you like. Reject deletes the cookie
          at once, stops events being tied to you and deletes the pages it
          recorded.{" "}
          <strong>Forget me</strong>, shown when you hold the cookie, deletes
          the cookie, every event and page visit tied to it and the record of
          your choice.
        </p>
        <p>
          You will be asked afresh if the notice changes, and a year after
          your last answer.
        </p>
      </ProseSection>

      <ProseSection title="Clearing them yourself">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            <strong>Everything:</strong> in your browser&apos;s privacy settings,
            clear cookies and site data for this site. That removes the cookies,
            local storage, session storage and the offline copy in one go.
          </li>
          <li>
            <strong>Signed-out progress only:</strong>{" "}
            <Link href="/settings" className={proseLink}>
              Settings
            </Link>
            , &ldquo;Clear progress on this device&rdquo;.
          </li>
          <li>Session storage also empties itself whenever you close the tab.</li>
        </ul>
        <p>
          Clearing site data signs you out and erases any signed-out progress
          on this device. Progress saved to an account is safe on the server.
          If you block cookies altogether, you can still play signed out, but
          you cannot sign in, and the cookie notice will return on every visit
          because the site has nowhere to remember your answer.
        </p>
        <p>
          Questions:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className={proseLink}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </ProseSection>
    </ProsePage>
  );
}
