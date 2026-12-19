"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useOpenRequested } from "@/components/after-hydration";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";
import {
  applyTheme,
  readStoredTheme,
  writeThemeCookie,
  type Theme,
} from "@/utils/theme";
import { forgetSceneWarning } from "@/components/desk/scene-warning";
import { applyFlatDesk } from "@/utils/flat-desk";
import { applyReduceMotion } from "@/utils/reduce-motion";
import { AccountButton } from "./account-button";
import { ThemeRadioGroup } from "./theme-radio-group";

type AccountDropdownProps = { name: string; theme: Theme; admin: boolean };

export function AccountDropdown({ name, theme, admin }: AccountDropdownProps) {
  const openRequested = useOpenRequested();
  const pathname = usePathname();

  async function signOut() {
    await authClient.signOut();
    writeThemeCookie(null);
    applyReduceMotion(false);
    applyFlatDesk(null);
    forgetSceneWarning();
    applyTheme(readStoredTheme());
    window.location.reload();
  }

  return (
    <DropdownMenu defaultOpen={openRequested}>
      <DropdownMenuTrigger asChild>
        <AccountButton name={name} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <ThemeRadioGroup persistedTheme={theme} />
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link
            href="/settings"
            prefetch={false}
            aria-current={pathname === "/settings" ? "page" : undefined}
          >
            Settings
          </Link>
        </DropdownMenuItem>
        {admin && (
          <DropdownMenuItem asChild>
            <Link
              href="/admin"
              prefetch={false}
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
            >
              Admin
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={signOut}>Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
