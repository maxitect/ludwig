import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrefilledReminderEmail } from "@/components/trail/prefilled-reminder-email";
import { ReminderForm } from "@/components/trail/reminder-form";
import { trailLanding } from "@/components/trail/trail-landing";
import { TrailStart } from "@/components/trail/trail-start";
import { TrailSteps } from "@/components/trail/trail-steps";
import { TrailTeaser } from "@/components/trail/trail-teaser";
import { SNOWED_IN_DESCRIPTION, SNOWED_IN_TITLE } from "@/config/trail";
import { getShellDay } from "@/lib/data/london-day";
import { isTrailTeaserPublished } from "@/lib/data/trail";

const title = SNOWED_IN_TITLE;
const description = SNOWED_IN_DESCRIPTION;

export const metadata: Metadata = {
  title: `${title}: a Ludwig Christmas puzzle trail`,
  description,
  alternates: { canonical: "/snowed-in" },
  openGraph: { title, description, type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default async function SnowedInPage() {
  if (!(await isTrailTeaserPublished())) notFound();
  const { slots, facts } = await trailLanding(await getShellDay());
  const firstClueOpen = slots[0].released;
  return (
    <TrailTeaser
      start={<TrailStart slots={slots} />}
      steps={<TrailSteps slots={slots} facts={facts} />}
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
