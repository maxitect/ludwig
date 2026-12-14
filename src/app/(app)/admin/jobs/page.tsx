import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Jobs } from "@/components/admin/jobs";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function JobsPage({
  searchParams,
}: Pick<PageProps<"/admin/jobs">, "searchParams">) {
  return (
    <AdminShell current="/admin/jobs" heading="Jobs">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({
  searchParams,
}: Pick<PageProps<"/admin/jobs">, "searchParams">) {
  const { range } = await searchParams;
  return <Jobs range={parseAdminRange(range)} />;
}
