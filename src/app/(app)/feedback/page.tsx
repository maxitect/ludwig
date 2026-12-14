import type { Metadata } from "next";
import { Suspense } from "react";
import { Credit, Walker } from "@/components/brand";
import { FeedbackForm } from "@/components/feedback/feedback-form";
import { ProsePage, ProseSection, proseLink } from "@/components/shell/prose-page";
import { PRIVACY_PATH } from "@/config/analytics";
import { FEEDBACK_PATH } from "@/config/feedback";
import { fanSiteDescription } from "@/config/site";
import { getTypeNames } from "@/lib/data/catalogue";
import { getCurrentUser } from "@/lib/data/user";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Feedback",
  description: fanSiteDescription("Tell us about a bug or an idea."),
  alternates: { canonical: FEEDBACK_PATH },
};

export default function FeedbackPage({ searchParams }: PageProps<"/feedback">) {
  return (
    <ProsePage>
      <Credit level={1} top="Tell us" bottom="Feedback" />
      <Suspense fallback={<Walker data-footer-pending />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </ProsePage>
  );
}

/** `?type=<key>` is about that puzzle type; anything else is about the site. */
async function Form({ searchParams }: Pick<PageProps<"/feedback">, "searchParams">) {
  const [{ type }, names, user] = await Promise.all([
    searchParams,
    getTypeNames(),
    getCurrentUser(),
  ]);
  const key = typeof type === "string" && Object.hasOwn(names, type) ? type : undefined;

  return (
    <ProseSection title={key ? `About ${names[key]}` : "About the site"}>
      <p>
        {user
          ? "If it needs a reply, we will write to your account's email address."
          : "We can only reply if you leave an address."}{" "}
        <Link href={PRIVACY_PATH} prefetch={false} className={proseLink}>
          What we keep
        </Link>
        .
      </p>
      <FeedbackForm key={key ?? "site"} type={key} askReplyEmail={!user} />
    </ProseSection>
  );
}
