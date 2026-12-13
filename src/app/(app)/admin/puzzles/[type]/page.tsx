import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { TypePuzzles } from "@/components/admin/puzzles";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

/** The id or slug is only known per request, so the route blocks rather than prerendering a shell for it. */
export const instant = false;

export default function TypePuzzlesPage(props: PageProps<"/admin/puzzles/[type]">) {
  return (
    <AdminShell current="/admin/puzzles" heading="Puzzles">
      <Load {...props} />
    </AdminShell>
  );
}

async function Load({ params, searchParams }: PageProps<"/admin/puzzles/[type]">) {
  const [{ type }, { range }] = await Promise.all([params, searchParams]);
  return <TypePuzzles typeKey={type} range={parseAdminRange(range)} />;
}
