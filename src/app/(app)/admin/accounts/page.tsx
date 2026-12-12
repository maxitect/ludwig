import { AdminShell } from "@/components/admin/admin-parts";
import { adminMetadata } from "@/components/admin/admit";
import { AccountList } from "@/components/admin/accounts";
import { ACCOUNT_SORTS, type AccountSort } from "@/config/admin";

export const generateMetadata = adminMetadata;

export default function AccountsPage({ searchParams }: Pick<PageProps<"/admin/accounts">, "searchParams">) {
  return (
    <AdminShell current="/admin/accounts" heading="Accounts">
      <Load searchParams={searchParams} />
    </AdminShell>
  );
}

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

async function Load({ searchParams }: Pick<PageProps<"/admin/accounts">, "searchParams">) {
  const params = await searchParams;
  const sort = ACCOUNT_SORTS.find((option) => option === first(params.sort)) ?? ("created" satisfies AccountSort);
  const page = Number(first(params.page));
  return (
    <AccountList
      query={{
        q: (first(params.q) ?? "").slice(0, 100),
        sort,
        descending: first(params.dir) ? first(params.dir) === "desc" : sort !== "name" && sort !== "email",
        page: Number.isInteger(page) && page >= 1 ? page : 1,
      }}
    />
  );
}
