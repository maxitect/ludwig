import type { Metadata } from "next";
import { QuickPlay } from "@/components/play/quick-play";
import { ANY_KIND } from "@/config/quick-play";

export const metadata: Metadata = {
  title: "Play | Ludwig.",
  robots: { index: false },
};

export default function PlayPage() {
  return <QuickPlay label={ANY_KIND.label} />;
}
