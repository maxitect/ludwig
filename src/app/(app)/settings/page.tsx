import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Credit, GridPaper, Walker } from "@/components/brand";
import { PasswordForm } from "@/components/settings/password-form";
import { SettingsForm } from "@/components/settings/settings-form";
import { getCurrentUser, getUserSettings, isAdmin } from "@/lib/data/user";

export const metadata: Metadata = {
  title: "Settings",
  description: "Your display name, theme, chess notation and motion.",
};

export default function SettingsPage() {
  return (
    <GridPaper className="flex-1">
      <main className="mx-auto flex max-w-xl flex-col gap-10 px-4 py-12 sm:px-8">
        <Credit level={1} top="Your account" bottom="Settings" />
        <Suspense fallback={<Walker data-footer-pending />}>
          <Settings />
        </Suspense>
      </main>
    </GridPaper>
  );
}

async function Settings() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in?next=/settings");
  const [settings, admin] = await Promise.all([
    getUserSettings(user.id),
    isAdmin(user.id),
  ]);
  return (
    <>
      <SettingsForm initial={{ name: user.name, ...settings }} />
      <PasswordForm />
      {admin && (
        <Link
          href="/admin"
          prefetch={false}
          className="font-display text-lg font-bold tracking-[0.04em] uppercase underline underline-offset-4 focus-visible:outline-3 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Analytics
        </Link>
      )}
    </>
  );
}
