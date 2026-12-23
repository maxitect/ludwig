"use client";

import { useEffect } from "react";
import { trackAppLaunch } from "@/utils/analytics-client";
import "@/utils/install-store";

/** Loads the install store with the page, so its listeners are on wherever the player starts, and notes a launch of the installed app. */
export function InstallWatcher() {
  useEffect(trackAppLaunch, []);
  return null;
}
