import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Walker } from "@/components/brand";
import { GO_TAGS, isGoTag } from "@/config/go-tags";
import { env } from "@/env";
import { GoForward } from "./go-forward";

export const metadata: Metadata = {
  title: "Ludwig.",
  robots: { index: false },
};

export function generateStaticParams() {
  return GO_TAGS.map((tag) => ({ tag }));
}

export default async function GoPage({ params }: PageProps<"/go/[tag]">) {
  const { tag } = await params;
  if (!isGoTag(tag)) notFound();
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <Walker />
      <Suspense fallback={null}>
        <GoForward awaitAnalytics={env.VERCEL_ENV === "production"} />
      </Suspense>
    </main>
  );
}
