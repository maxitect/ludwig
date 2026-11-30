import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrefilledReminderEmail } from "@/components/trail/prefilled-reminder-email";
import { ReminderForm } from "@/components/trail/reminder-form";
import { TrailTeaser } from "@/components/trail/trail-teaser";
import { isTrailTeaserPublished } from "@/lib/data/trail";

const title = "The Snowed-In Case | Ludwig.";
const description =
  "A locked room at a snowbound hotel, six suspects and a ledger of debts. An unofficial fan piece with an original story.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default async function SnowedInPage() {
  if (!(await isTrailTeaserPublished())) notFound();
  return (
    <TrailTeaser
      reminder={
        <>
          <ReminderForm />
          <Suspense>
            <PrefilledReminderEmail />
          </Suspense>
        </>
      }
    />
  );
}
