import { connection } from "next/server";
import { getWeekSetPaths } from "@/lib/data/this-week";

/** This week's set, for the service worker to keep: today's dailies and the week's pair. */
export async function GET() {
  await connection();
  return Response.json({ paths: await getWeekSetPaths() });
}
