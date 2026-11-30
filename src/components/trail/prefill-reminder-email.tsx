"use client";

import { useEffect } from "react";
import { REMINDER_EMAIL_ID } from "@/components/trail/reminder-form";

/** Fills the form's address field once the session has been read, unless the visitor has already typed one, so the form itself never remounts. */
export function PrefillReminderEmail({ email }: { email: string }) {
  useEffect(() => {
    const input = document.getElementById(REMINDER_EMAIL_ID);
    if (input instanceof HTMLInputElement && input.value === "") {
      input.value = email;
    }
  }, [email]);
  return null;
}
