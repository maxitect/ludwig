import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, Suspense } from "react";
import { Credit, GridPaper, Walker } from "@/components/brand";
import { Dashboard } from "@/components/admin/dashboard";
import {
  ADMIN_RANGES,
  DEFAULT_ADMIN_RANGE,
  type AdminRange,
} from "@/config/admin";
import { getCurrentUser, isAdmin } from "@/lib/data/user";

/** Session row, then `admins` row, once per request. A non-admin gets the not-found page, title included. */
const admitOrNotFound = cache(async () => {
  const user = await getCurrentUser({ disableCookieCache: true });
  if (!user || !(await isAdmin(user.id))) notFound();
});

export async function generateMetadata(): Promise<Metadata> {
  await admitOrNotFound();
  return { title: "Admin", robots: { index: false, follow: false } };
}

export default function AdminPage({
  searchParams,
}: Pick<PageProps<"/admin">, "searchParams">) {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-5xl flex-col gap-10 px-4 py-12 sm:px-8">
        <Suspense fallback={<Walker data-footer-pending />}>
          <Admin searchParams={searchParams} />
        </Suspense>
      </main>
    </GridPaper>
  );
}

async function Admin({
  searchParams,
}: Pick<PageProps<"/admin">, "searchParams">) {
  await admitOrNotFound();
  const { range } = await searchParams;
  const days =
    ADMIN_RANGES.find((option) => String(option) === range) ??
    DEFAULT_ADMIN_RANGE;
  return (
    <>
      <Credit level={1} top="Analytics" bottom="Admin" />
      <Dashboard days={days satisfies AdminRange} />
    </>
  );
}
