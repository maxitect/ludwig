import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Play } from "@/components/admin/play";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function PlayPage({
  searchParams,
}: Pick<PageProps<"/admin/play">, "searchParams">) {
  return (
    <AdminShell current="/admin/play" heading="Play">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({
  searchParams,
}: Pick<PageProps<"/admin/play">, "searchParams">) {
  const { range } = await searchParams;
  return <Play range={parseAdminRange(range)} />;
}
