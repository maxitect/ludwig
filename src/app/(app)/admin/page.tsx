import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Overview } from "@/components/admin/overview";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function OverviewPage({
  searchParams,
}: Pick<PageProps<"/admin">, "searchParams">) {
  return (
    <AdminShell current="/admin" heading="Overview">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({
  searchParams,
}: Pick<PageProps<"/admin">, "searchParams">) {
  const { range } = await searchParams;
  return <Overview range={parseAdminRange(range)} />;
}
