import type { Metadata } from "next";
import Link from "next/link";
import { Credit } from "@/components/brand";
import {
  ProsePage,
  ProseSection,
  ProseSubheading,
  ProseTable,
  proseLink,
} from "@/components/shell/prose-page";
import { CONTACT_EMAIL, DATA_CONTROLLER } from "@/config/about";
import { fanSiteDescription } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: fanSiteDescription(
    "What the site keeps about you, why, for how long, who else handles it, and how to see, correct or delete it.",
  ),
  alternates: { canonical: "/privacy" },
};

const LAST_UPDATED = "23 December 2026";

const mail = (
  <a href={`mailto:${CONTACT_EMAIL}`} className={proseLink}>
    {CONTACT_EMAIL}
  </a>
);

const Basis = ({ children }: { children: React.ReactNode }) => (
  <p className="border-l-2 border-border pl-3 text-sm italic">
    Lawful basis: {children}
  </p>
);

export default function PrivacyPage() {
  return (
    <ProsePage>
      <Credit level={1} top="What is kept, and why" bottom="Privacy" />
      <p className="text-sm">Last updated: {LAST_UPDATED}</p>
      <p>
        This page says what the site keeps about you, why, for how long, and
        how to get it back or have it deleted. The short version: you can play
        everything without an account, nothing here is sold or used for
        advertising, and the list of what is kept is short.
      </p>
      <p>
        The cookies and browser storage have their own page:{" "}
        <Link href="/cookies" className={proseLink}>
          Cookies
        </Link>
        .
      </p>

      <ProseSection title="Who is responsible">
        <p>
          Ludwig is an unofficial fan site, run by {DATA_CONTROLLER.name},
          registered in England and Wales, company number{" "}
          {DATA_CONTROLLER.companyNumber}, registered office{" "}
          {DATA_CONTROLLER.registeredOffice}, ICO registration{" "}
          {DATA_CONTROLLER.icoNumber}. In data protection terms that company is
          the controller, which means it decides what is collected and answers
          for it. On this page, &ldquo;we&rdquo; means the company.
        </p>
        <p>
          For anything on this page, email {mail}. There is no data protection
          officer or representative, because a site this size does not need
          one.
        </p>
      </ProseSection>

      <ProseSection title="What is kept, and why">
        <p>
          The law asks for a reason (a &ldquo;lawful basis&rdquo;) for each use
          of personal data. Each one is named below.
        </p>

        <ProseSubheading>If you only visit and play</ProseSubheading>
        <p>
          <strong>Your progress stays on your device.</strong> Signed out, the
          puzzles you start and solve are saved in your browser, not on the
          server. We never see them.
        </p>
        <p>
          <strong>Page views.</strong> Vercel Web Analytics counts which pages
          are opened, the site you came from, your country, and your browser,
          operating system and kind of device. Vercel Speed Insights times how
          fast pages load. Neither sets a cookie, and neither gives us anything
          that picks you out. Vercel tells one visitor from another for a day
          using a hash made from the request, then discards it. We keep the
          daily totals.
        </p>
        <p>
          <strong>Play events.</strong> When a puzzle is started, solved,
          helped by a hint, shared or printed, and when a visit arrives through a tagged
          link, the site records a small event. It also records one when it
          offers, after a solve, to install itself as an app, when you open the
          install prompt or the install steps, when your browser reports that the
          site was installed, and when the installed app is opened. And it
          records when a line suggesting an account or the morning email is
          shown, when that line is pressed, when an account is made from it,
          and when the morning email is ticked on the sign-up form. An event
          holds the kind of event, the puzzle if there is one, the time, your
          country, whether you are on a phone, tablet or computer, whether you
          were signed in, whether the site was running as an installed app, and
          the tag of the link if it came from one. It holds no IP address, no
          browser details and no account. Unless you accepted the cookie below,
          nothing ties one event to another or to you. The events about
          the lines suggesting an account or the morning email are never tied
          to you, even if you accepted it.
        </p>
        <Basis>
          legitimate interests, for page views and play events. We want to know
          which puzzles get played and finished, so we know what to make more
          of, whether the installed app gets used, and whether the lines
          suggesting an account or the morning email are wanted.
        </Basis>
        <p>
          <strong>The visitor cookie, only if you accept it.</strong> If you
          press Accept on the cookie notice, the site sets a cookie holding a
          random ID. Play events, and the events about installing and opening the
          app, then carry that ID, so we can tell that a visit from a certain
          link led to puzzles being started and solved, and whether people who
          install the app play more. The events about the lines suggesting an
          account or the morning email do not carry it. If you accepted an
          earlier version of the notice, the ID is not used again until you
          answer the new one.
        </p>
        <p>
          <strong>Which pages you visit, only if you accept the cookie.</strong>{" "}
          With the cookie, the site also records which of its pages you visited,
          in order, and the website you came from, if any. For the website you
          came from it keeps only its name, such as a search engine&apos;s, never
          the page or the search you made there. For your own pages it keeps
          only the address of the page, without anything after a question mark
          or a hash. Pages that could carry a personal link, such as sign-in,
          account, unsubscribe and admin pages, are never recorded. The
          pages are held in your browser until you leave, then sent together in
          one request. Without the cookie none of this is recorded, and nothing
          is kept in your browser. The ID is never linked to an account and
          never sent to anyone else. The site also records your choice, the
          version of the notice you saw and the time, as proof that you agreed.
        </p>
        <Basis>consent. Reject and nothing changes about how the site works.</Basis>
        <p>
          <strong>Turning away floods of requests.</strong> The site counts
          requests so a script cannot hammer it. For play events, the
          reminder form and the morning email form, the counter is filed under a keyed hash of your IP
          address, not the address itself, and the hash cannot be turned back
          into it. Feedback sent signed out is counted the same way. For the sign-in system, the counter is filed under the IP
          address itself.
        </p>
        <Basis>
          legitimate interests, in keeping the site up and making passwords
          hard to guess.
        </Basis>
        <p>
          <strong>Error reports.</strong> When something breaks, in your
          browser or on the server, a report goes to Sentry so it can be fixed.
          It holds the error and where in the code it happened, the address of
          the page without anything after a question mark, your browser and
          kind of device, and the time. Before it is sent, email addresses,
          what you typed into a puzzle, cookies and request headers are taken
          out. It sets no cookie, stores nothing in your browser and does not
          follow what you do. A report from your browser reaches Sentry from
          your IP address, as any request does; Sentry is set not to store it.
        </p>
        <Basis>legitimate interests, in finding and fixing faults.</Basis>
        <p>
          <strong>The host sees every request.</strong> Like any website, the
          site is served by a hosting company, Vercel, whose servers receive
          your IP address and browser details with each page you load. Vercel
          uses them to deliver the page and to block attacks. The country in a
          play event comes from this: Vercel works it out from the address and
          passes on only the two-letter country code.
        </p>

        <ProseSubheading>If you send feedback</ProseSubheading>
        <p>
          <strong>Only when you choose to.</strong> A report about a puzzle, or
          a message about a puzzle type or the site, holds what you wrote, the
          reason you picked, what it is about and the time. It never includes
          what you have entered in a puzzle. Signed in, it is tied to your
          account, and we may answer at your account&apos;s address. Signed out,
          you may leave an email address; it is used only to answer that
          message. A report of a wrong answer is also emailed to us at once.
        </p>
        <Basis>
          legitimate interests, in fixing puzzles that are wrong and making the
          site better.
        </Basis>
        <p>
          <strong>Ratings.</strong> With an account, you can say whether you
          liked a puzzle you have solved. The site keeps that choice and when
          you made it, and you can change or remove it. No other player sees it.
        </p>
        <Basis>legitimate interests, in knowing which puzzles are enjoyed.</Basis>

        <ProseSubheading>If you create an account</ProseSubheading>
        <p>
          An account needs a display name, an email address and a password. The
          password is stored only as a scrambled hash that cannot be read back.
          With an account the site keeps, on the server:
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            <strong>Your play history:</strong> each puzzle you start, when you
            started and finished it, how long it took, what you have entered so
            far, and each check, hint or reveal you used. Your streaks and
            statistics are worked out from this.
          </li>
          <li>
            <strong>Your settings and favourites:</strong> theme, chess
            notation, reduced motion, favourite puzzle types, when you last
            opened each type&apos;s page, and your two email choices.
          </li>
          <li>
            <strong>Your sign-in sessions:</strong> one record per device you
            sign in on, with the time, your IP address and your
            browser&apos;s description of itself.
          </li>
        </ul>
        <Basis>
          contract, for the account, history and settings. This is what an
          account is; without it there is nothing to save your progress to.
        </Basis>
        <Basis>
          legitimate interests, for the IP address and browser details on a
          session, in being able to look into a break-in or misuse of an
          account. Nothing on the site reads them otherwise.
        </Basis>
        <p>
          We can see accounts and their play history on an admin page. We use it
          to answer questions from players and to look into anything odd. Play
          history is also counted, in total, to see how the site is used.
        </p>
        <Basis>
          legitimate interests, in supporting players and knowing what gets
          played.
        </Basis>

        <ProseSubheading>If you ask for emails</ProseSubheading>
        <p>
          <strong>Account emails.</strong> Verifying your address, resetting a
          password, confirming a change of address, a note if someone tries to
          sign up with your address, and a last note when you delete your
          account. These are part of running the account.
        </p>
        <Basis>contract.</Basis>
        <p>
          <strong>Two optional emails.</strong> A daily digest of today&apos;s
          puzzles, with a few picked from what you have played and favourited,
          and a nudge before a streak ends. Both are off until you tick them,
          the digest on the sign-up form or either in{" "}
          <Link href="/settings" className={proseLink}>
            Settings
          </Link>
          . The site records when it last sent you each one, so you never get
          two in a day.
        </p>
        <Basis>consent.</Basis>
        <p>
          <strong>The morning puzzles, without an account.</strong> If you
          leave your address after solving a daily puzzle, the site keeps the
          address, when you asked, when you confirmed and when it last sent you
          an email. Nothing is sent until you press Confirm, apart from the
          email asking you to. After that you get the day&apos;s puzzles each
          morning, and every one has a link that stops them and deletes the
          address. If you later make an account with the same address and
          verify it, the choice moves to the account&apos;s daily digest and
          this separate record is deleted, all but its random ID, which the
          account keeps so that the link in an older email still stops them. The address is never added to any
          other list.
        </p>
        <Basis>consent.</Basis>
        <p>
          <strong>The Snowed-In Case reminder.</strong> This needs no account.
          If you leave your address, the site keeps the address, when you asked
          and when you confirmed, and sends one email on the day the first clue
          opens. The address is never added to any other list.
        </p>
        <Basis>consent.</Basis>
      </ProseSection>

      <ProseSection title="How long it is kept">
        <ProseTable caption="Retention periods" head={["What", "How long"]}>
          <tr>
            <th scope="row" className="font-normal">Account, play history, settings, favourites</th>
            <td>Until you delete your account, or ask us to</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Feedback, and any reply address left with it</th>
            <td>
              2 years from when you sent it. Sooner if the puzzle it is about is
              removed, you delete your account, or you ask us to
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Puzzle ratings</th>
            <td>Until you remove the rating or delete your account</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Sign-in session</th>
            <td>
              Ends when you sign out, or after 30 days without a visit. Signing
              out deletes its record, and a record that simply lapses, with its
              IP address, is deleted the next morning
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Verification and password-reset links</th>
            <td>They stop working after an hour, and are deleted the next morning</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Visitor cookie and its ID on the server</th>
            <td>
              13 months from when you pressed Accept, or until you press Reject
              or Forget me
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Record of your cookie choice</th>
            <td>13 months, as proof of consent. Forget me deletes it at once</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Play events</th>
            <td>
              Kept, with no end date, so the site can show how it is used over
              any period. Without the visitor cookie they hold nothing that
              picks anyone out. When a visitor ID is deleted, its events stay
              but no longer carry it
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">The pages you visited, and the site you came from (only with the visitor cookie)</th>
            <td>
              Deleted with the visitor ID: 13 months from when you pressed
              Accept, or at once when you press Reject or Forget me
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Page-view totals</th>
            <td>
              Kept, with no end date. They are daily counts and hold nothing
              about any one visitor
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Request counters for play events and feedback sent signed out, play events (hashed IP address)</th>
            <td>Up to about a day</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Request counters, reminder form (hashed IP address and address)</th>
            <td>Until 14 days after the special airs</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Request counters, sign-in system (IP address) and account actions (your account)</th>
            <td>
              A day after the last request. Counters for your account are
              deleted with it
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Reminder address, unconfirmed</th>
            <td>7 days</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Reminder address, confirmed</th>
            <td>
              Until 14 days after the special airs, or at once if you use the
              link in either email
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Morning email address without an account, unconfirmed</th>
            <td>7 days</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Morning email address without an account, confirmed</th>
            <td>
              Until you use the link in any of the emails, or ask us to delete
              it, or verify an account with the same address
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Request counters, morning email form (hashed IP address and address)</th>
            <td>A day after the last request</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Sent emails, at the email provider</th>
            <td>Up to 30 days</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Error reports, at Sentry</th>
            <td>Up to 90 days</td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Database backups</th>
            <td>
              6 hours. The database can be wound back up to 6 hours, so
              anything deleted is gone from there too within 6 hours
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal">Test copies of the database</th>
            <td>
              When we test a change before release, the host makes a private copy
              of the database for it. Every account except the owner&apos;s and
              test accounts, and every reminder and morning email address,
              visitor record and signed-out message, is
              removed from the copy before anything runs on it, and the copy is
              deleted when the work is finished
            </td>
          </tr>
        </ProseTable>
      </ProseSection>

      <ProseSection title="Who else handles it">
        <p>
          Four companies process data for the site, each under its own
          published data processing terms. None may use it for its own
          purposes. Nothing is sold, and nothing goes to advertisers, because
          there are none.
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            <strong>Vercel</strong> hosts the site and provides Web Analytics
            and Speed Insights. The site&apos;s server code is set to run in
            London, and pages are also cached on Vercel&apos;s network around
            the world. Vercel is a US company and says its main processing is
            in the United States.
          </li>
          <li>
            <strong>Neon</strong> runs the database, which is in London (AWS
            eu-west-2). Neon is part of Databricks, a US company.
          </li>
          <li>
            <strong>Resend</strong> sends the emails. It receives your address
            and the email itself. Resend is a US company and processes data in
            the United States.
          </li>
          <li>
            <strong>Sentry</strong> receives the error reports described above,
            and keeps them in the European Union (Germany). Sentry is a US
            company.
          </li>
        </ul>
        <p>
          <strong>Transfers outside the UK.</strong> Because all four are US
          companies, some data can be handled in the United States. Each states
          a safeguard for that in its own terms:
        </p>
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>
            Vercel: the UK International Data Transfer Addendum forms part of
            its data processing agreement, and Vercel says it is certified
            under the UK Extension to the EU&ndash;US Data Privacy Framework.
          </li>
          <li>
            Neon (Databricks): standard contractual clauses with the UK
            Addendum.
          </li>
          <li>
            Resend: standard contractual clauses with the UK Addendum, and
            Resend says it is certified under the UK Extension to the
            EU&ndash;US Data Privacy Framework.
          </li>
          <li>
            Sentry says it is certified under the UK Extension to the
            EU&ndash;US Data Privacy Framework and relies on it, and its data
            processing terms also carry UK transfer clauses.
          </li>
        </ul>
        <p>
          We would also hand over data if the law required it. That has never
          happened.
        </p>
      </ProseSection>

      <ProseSection title="Your rights" id="rights">
        <p>
          You have these rights over your personal data. None costs anything.
          Where the site can do it for you, use the site; otherwise email {mail}{" "}
          and we will reply within one month.
        </p>
        <ProseTable caption="Your rights and how to use them" head={["Right", "How to use it"]}>
          <tr>
            <th scope="row" className="font-normal"><strong>See what is held, and take a copy</strong> (access and portability)</th>
            <td>
              <Link href="/settings" className={proseLink}>Settings</Link>,
              &ldquo;Download my data&rdquo;, gives you a JSON file of your
              account, settings, favourites, play history, streaks, email
              choices, feedback and ratings. For anything else, email us
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal"><strong>Correct it</strong> (rectification)</th>
            <td>
              Change your display name or email address in{" "}
              <Link href="/settings" className={proseLink}>Settings</Link>
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal"><strong>Delete it</strong> (erasure)</th>
            <td>
              <Link href="/settings" className={proseLink}>Settings</Link>,
              &ldquo;Delete account&rdquo;, removes the account and everything
              tied to it, and emails you to confirm. &ldquo;Forget me&rdquo;
              under Cookie settings in the footer deletes the visitor ID, its
              events, the pages it visited and the record of your choice. The link in a reminder
              email, or in a morning email without an account, deletes that
              address; or email us and we will. &ldquo;Clear progress on this device&rdquo;
              in Settings empties what is saved in your browser
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal"><strong>Withdraw consent</strong></th>
            <td>
              Cookie: Cookie settings in the footer, then Reject. Emails: untick
              them in{" "}
              <Link href="/settings" className={proseLink}>Settings</Link>, or
              use the unsubscribe link in the email. Withdrawing is as easy as
              agreeing was, and does not undo what happened before
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal"><strong>Object</strong></th>
            <td>
              Email us. This applies to what rests on legitimate interests: page
              views, play events, request counting and session details. A play
              event without the visitor cookie cannot be tied to anyone, so we
              cannot pick yours out; there is no switch for it, so email is how
              you object. For an account, the plainest remedy is to delete it
              yourself in Settings, or ask us to
            </td>
          </tr>
          <tr>
            <th scope="row" className="font-normal"><strong>Restrict</strong> how it is used while a question is settled</th>
            <td>Email us</td>
          </tr>
        </ProseTable>
        <p>
          If you write to us from the address on your account, that is enough
          to show the account is yours. If you write from another address we will
          ask you to confirm from the account&apos;s one first.
        </p>
        <p>
          A request about the visitor cookie is different: the ID is not tied to
          a name or an account, so we can only find its records if you tell us
          the ID. That includes the pages that ID visited. Forget me does the same
          job without an email.
        </p>
      </ProseSection>

      <ProseSection title="If you are unhappy">
        <p>
          Tell us first, if you are willing, and we will try to put it right:{" "}
          {mail}.
        </p>
        <p>
          You also have the right to complain to the Information
          Commissioner&apos;s Office, the UK&apos;s data protection regulator, at
          any time:{" "}
          <a href="https://ico.org.uk/make-a-complaint/" className={proseLink}>
            ico.org.uk/make-a-complaint
          </a>
          .
        </p>
      </ProseSection>

      <ProseSection title="Do you have to give any of this?">
        <p>
          No. The whole site works without an account, without the cookie and
          without any email.
        </p>
        <p>
          If you want an account, the name, email address and password are
          required, because the account cannot work without them. Everything
          else is optional.
        </p>
      </ProseSection>

      <ProseSection title="Automated decisions">
        <p>
          There are none. Nothing here profiles you or makes a decision about
          you by machine.
        </p>
      </ProseSection>

      <ProseSection title="Children">
        <p>
          The site is for a general audience. It is not aimed at children, and
          it does not ask your age.
        </p>
        <p>
          Whatever your age, there are no adverts, nothing is sold, and no
          profile of you is built. Signed out, your play is not stored on the
          server under your name.
        </p>
        <p>
          If you are under 13, please ask a parent or guardian before you
          create an account, accept the cookie or ask for emails. If you are a
          parent or guardian and think your child has given the site their
          details, email us and we will delete them.
        </p>
      </ProseSection>

      <ProseSection title="Changes to this page">
        <p>
          When what the site keeps changes, this page changes with it, and the
          date at the top moves. If the change affects the cookie you were asked
          about, you will be asked again.
        </p>
      </ProseSection>
    </ProsePage>
  );
}
