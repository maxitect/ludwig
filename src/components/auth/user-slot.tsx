import { LocalProgressMerge } from "@/components/auth/local-progress-merge";
import { AccountMenu } from "@/components/shell/account-menu";
import { GuestMenu } from "@/components/shell/guest-menu";
import { FlatDeskSync } from "@/components/shell/flat-desk-sync";
import { ReduceMotionSync } from "@/components/shell/reduce-motion-sync";
import { ThemeSync } from "@/components/shell/theme-sync";
import { getCurrentUser, getUserSettings, isAdmin } from "@/lib/data/user";
import { firstName } from "@/utils/first-name";

export async function UserSlot() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <>
        <ThemeSync />
        <ReduceMotionSync reduceMotion={false} />
        <FlatDeskSync flatDesk={false} />
        <GuestMenu />
      </>
    );
  }

  const [{ theme, reduceMotion, flatDesk }, admin] = await Promise.all([
    getUserSettings(user.id),
    isAdmin(user.id),
  ]);
  return (
    <>
      <ThemeSync theme={theme} />
      <ReduceMotionSync reduceMotion={reduceMotion} />
      <FlatDeskSync flatDesk={flatDesk} />
      <LocalProgressMerge />
      <AccountMenu name={firstName(user.name)} theme={theme} admin={admin} />
    </>
  );
}
