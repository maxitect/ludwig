import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuickPlay } from "@/components/play/quick-play";
import { QUICK_PLAY_KINDS, resolveKind } from "@/config/quick-play";
import { registry } from "@/puzzles/registry";

/** Only the named kinds prerender; a type key renders on its first request. */
export function generateStaticParams() {
  return QUICK_PLAY_KINDS.map(({ key }) => ({ kind: key }));
}

export const metadata: Metadata = {
  title: "Play | Ludwig.",
  robots: { index: false },
};

export default async function PlayKindPage({
  params,
}: PageProps<"/play/[kind]">) {
  const { kind } = await params;
  const resolved = resolveKind(kind, Object.keys(registry));
  if (!resolved) notFound();
  return <QuickPlay kind={resolved.key} label={resolved.label} />;
}
