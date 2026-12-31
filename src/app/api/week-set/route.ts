import { connection } from "next/server";
import { probeDatabase, unlessDatabaseDown } from "@/lib/data/database-down";
import { getWeekSetPaths } from "@/lib/data/this-week";

/** This week's set, for the service worker to keep: today's dailies and the week's pair. */
export async function GET() {
  await connection();
  return unlessDatabaseDown(async () => {
    // Asked first: a `use cache` read that fails is logged by Next as unhandled, whoever catches it.
    const outage = await probeDatabase();
    if (outage) throw outage;
    return Response.json({ paths: await getWeekSetPaths() });
  }, new Response(null, { status: 503 }));
}
