import type { Metadata } from "next";
import { targetMetadata } from "../target-metadata";

export { default, generateStaticParams } from "../page";

export async function generateMetadata({ params }: PageProps<"/go/[tag]/snowed-in">): Promise<Metadata> {
  return targetMetadata((await params).tag, ["snowed-in"]);
}
