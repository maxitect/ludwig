"use client";

import { useSyncExternalStore } from "react";
import { trackEvent } from "./analytics-client";
import { installSteps, isStandalone } from "./install-platform";
import { HELD_PROMPT } from "./install-prompt-init";
import { londonDate } from "./london-time";

const LINE_KEY = "ludwig:install-line";

const listeners = new Set<() => void>();
/** Set while the browser holds an unused `beforeinstallprompt` event. */
let ask: (() => Promise<boolean>) | null = null;
let installed = false;

function emit() {
  listeners.forEach((listener) => listener());
}

function hold(event: Event) {
  const offered = event as Event & {
    prompt: () => Promise<unknown>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
  };
  ask = async () => {
    await offered.prompt();
    trackEvent({ kind: "install_prompted" });
    return (await offered.userChoice).outcome === "accepted";
  };
  installed = false;
  emit();
}

if (typeof window !== "undefined") {
  const { [HELD_PROMPT]: held } = window as Window & { [HELD_PROMPT]?: Event };
  if (held) hold(held);
  // The script in <head> has already prevented its default.
  window.addEventListener("beforeinstallprompt", hold);
  window.addEventListener("appinstalled", () => {
    ask = null;
    installed = true;
    trackEvent({ kind: "installed" });
    emit();
  });
}

/** What this browser can offer now: its own prompt, the steps for iOS or for Safari on a Mac, or nothing. */
export function installOffer() {
  if (installed || isStandalone()) return null;
  return ask ? "prompt" : installSteps(navigator.userAgent, navigator.maxTouchPoints);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Null on the server and during hydration. */
export function useInstallOffer() {
  return useSyncExternalStore(subscribe, installOffer, () => null);
}

/** Opens the browser's install prompt. Call it from a press: the browser refuses it otherwise. */
export async function promptInstall() {
  const prompt = ask;
  if (!prompt) return;
  // The browser allows one `prompt()` an event.
  ask = null;
  try {
    installed = await prompt();
  } finally {
    emit();
  }
}

let stepsOpened = false;

/** The player opened the steps of a browser that installs by hand. Counted once a page load, however often they fold. */
export function installStepsOpened() {
  if (stepsOpened) return;
  stepsOpened = true;
  trackEvent({ kind: "install_prompted" });
}

/** The London date the line was shown, `undefined` while it never has been, `null` where storage cannot say. */
export function installLineDate() {
  try {
    return localStorage.getItem(LINE_KEY) ?? undefined;
  } catch {
    return null;
  }
}

/**
 * Whether to show the solved footer's install line after this solve. It is shown once on a device, on the first
 * solve where there is something to offer; the stored date is when.
 */
export function claimInstallLine() {
  if (!installOffer()) return false;
  try {
    if (localStorage.getItem(LINE_KEY)) return false;
    localStorage.setItem(LINE_KEY, londonDate(new Date()));
    trackEvent({ kind: "install_offered" });
    return true;
  } catch {
    return false;
  }
}
