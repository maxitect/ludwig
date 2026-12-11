import type { Metadata } from "next";
import { TitleSequence } from "./_components/title-sequence";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  return <TitleSequence />;
}
