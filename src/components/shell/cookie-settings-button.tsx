"use client";

import { setCookieSettingsOpen } from "@/utils/consent-store";

export function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={() => setCookieSettingsOpen(true)}
      className="cursor-pointer underline underline-offset-4"
    >
      Cookie settings
    </button>
  );
}
