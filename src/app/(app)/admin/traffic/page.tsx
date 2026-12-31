import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Traffic } from "@/components/admin/traffic";
import { parseAdminRange, parseLeftOutCountry } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function TrafficPage({
  searchParams,
}: Pick<PageProps<"/admin/traffic">, "searchParams">) {
  return (
    <AdminShell current="/admin/traffic" heading="Traffic">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({
  searchParams,
}: Pick<PageProps<"/admin/traffic">, "searchParams">) {
  const { range, without } = await searchParams;
  return <Traffic range={parseAdminRange(range)} without={parseLeftOutCountry(without)} />;
}
