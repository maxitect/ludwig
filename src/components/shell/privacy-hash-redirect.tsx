"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { PRIVACY_PATH } from "@/config/analytics";

/** The old `/about#privacy` link: a fragment never reaches the server, so the page sends the visitor on once it loads. */
export function PrivacyHashRedirect() {
  const router = useRouter();
  useEffect(() => {
    const redirect = () => {
      if (window.location.hash === "#privacy") router.replace(PRIVACY_PATH);
    };
    redirect();
    window.addEventListener("hashchange", redirect);
    return () => window.removeEventListener("hashchange", redirect);
  }, [router]);
  return null;
}
