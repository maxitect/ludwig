import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrefilledReminderEmail } from "@/components/trail/prefilled-reminder-email";
import { ReminderForm } from "@/components/trail/reminder-form";
import { trailSlots } from "@/components/trail/trail-slots";
import { TrailSteps } from "@/components/trail/trail-steps";
import { TrailTeaser } from "@/components/trail/trail-teaser";
import {
  getTrailSteps,
  getTrailToday,
  isTrailTeaserPublished,
} from "@/lib/data/trail";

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
  const slots = trailSlots(await getTrailSteps(), await getTrailToday());
  const firstClueOpen = slots[0].released;
  return (
    <TrailTeaser
      steps={<TrailSteps slots={slots} />}
      firstClueOpen={firstClueOpen}
      reminder={
        !firstClueOpen && (
          <>
            <ReminderForm />
            <Suspense>
              <PrefilledReminderEmail />
            </Suspense>
          </>
        )
      }
    />
  );
}
