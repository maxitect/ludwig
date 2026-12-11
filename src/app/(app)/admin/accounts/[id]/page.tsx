import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { AccountView } from "@/components/admin/accounts";
import { parseAdminRange } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function AccountViewPage(props: PageProps<"/admin/accounts/[id]">) {
  return (
    <AdminShell current="/admin/accounts" heading="Accounts">
      <Load {...props} />
    </AdminShell>
  );
}

async function Load({ params, searchParams }: PageProps<"/admin/accounts/[id]">) {
  const [{ id }, { range }] = await Promise.all([params, searchParams]);
  return <AccountView id={id} range={parseAdminRange(range)} />;
}
