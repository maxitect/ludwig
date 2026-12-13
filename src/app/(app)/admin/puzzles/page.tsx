import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { PuzzleTypes } from "@/components/admin/puzzles";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function PuzzleTypesPage({
  searchParams,
}: Pick<PageProps<"/admin/puzzles">, "searchParams">) {
  return (
    <AdminShell current="/admin/puzzles" heading="Puzzles">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

async function Load({
  searchParams,
}: Pick<PageProps<"/admin/puzzles">, "searchParams">) {
  const { range } = await searchParams;
  return <PuzzleTypes range={parseAdminRange(range)} />;
}
