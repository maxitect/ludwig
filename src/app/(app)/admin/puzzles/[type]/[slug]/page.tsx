import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { PuzzleView } from "@/components/admin/puzzles";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

/** The id or slug is only known per request, so the route blocks rather than prerendering a shell for it. */
export const instant = false;

export default function PuzzleViewPage(props: PageProps<"/admin/puzzles/[type]/[slug]">) {
  return (
    <AdminShell current="/admin/puzzles" heading="Puzzles">
      <Load {...props} />
    </AdminShell>
  );
}

async function Load({ params, searchParams }: PageProps<"/admin/puzzles/[type]/[slug]">) {
  const [{ type, slug }, { range }] = await Promise.all([params, searchParams]);
  return <PuzzleView typeKey={type} slug={slug} range={parseAdminRange(range)} />;
}
