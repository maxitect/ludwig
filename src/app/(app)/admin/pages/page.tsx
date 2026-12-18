import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Pages } from "@/components/admin/pages";
import { parseAdminRange, parsePagesOrder } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function PagesPage({ searchParams }: Pick<PageProps<"/admin/pages">, "searchParams">) {
  return (
    <AdminShell current="/admin/pages" heading="Pages">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({ searchParams }: Pick<PageProps<"/admin/pages">, "searchParams">) {
  const { range, sort, dir, show } = await searchParams;
  return <Pages view={{ range: parseAdminRange(range), ...parsePagesOrder(sort, dir, show) }} />;
}
