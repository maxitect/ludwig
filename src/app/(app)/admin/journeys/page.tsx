import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Journeys } from "@/components/admin/journeys";
import { JOURNEY_PLAYS, parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function JourneysPage({
  searchParams,
}: Pick<PageProps<"/admin/journeys">, "searchParams">) {
  return (
    <AdminShell current="/admin/journeys" heading="Journeys">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({ searchParams }: Pick<PageProps<"/admin/journeys">, "searchParams">) {
  const { range, source, play } = await searchParams;
  return (
    <Journeys
      range={parseAdminRange(range)}
      source={typeof source === "string" ? source : undefined}
      play={JOURNEY_PLAYS.find((value) => value === play)}
    />
  );
}
