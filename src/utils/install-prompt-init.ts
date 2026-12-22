/** Where the script below leaves the event for `install-store.ts`. */
export const HELD_PROMPT = "heldInstallPrompt";

/** Runs in <head>: Chrome can fire the event, once a load, before the store's chunk has run. Its default is Android's own bar. */
export const installPromptInitScript = `addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.${HELD_PROMPT}=e})`;
