import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { Search } from "@/components/admin/search";
import { parseAdminRange, parseSearchOrder } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function SearchPage({ searchParams }: Pick<PageProps<"/admin/search">, "searchParams">) {
  return (
    <AdminShell current="/admin/search" heading="Search">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({ searchParams }: Pick<PageProps<"/admin/search">, "searchParams">) {
  const { range, qsort, qdir, psort, pdir } = await searchParams;
  return (
    <Search
      view={{
        range: parseAdminRange(range),
        queries: parseSearchOrder(qsort, qdir),
        pages: parseSearchOrder(psort, pdir),
      }}
    />
  );
}
