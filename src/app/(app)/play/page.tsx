import type { Metadata } from "next";
import { QuickPlay } from "@/components/play/quick-play";

export const metadata: Metadata = {
  title: "Play | Ludwig.",
  robots: { index: false },
};

export default function PlayPage() {
  return <QuickPlay />;
}
