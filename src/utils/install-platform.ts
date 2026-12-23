/** Safari's own user agent ends here; a browser or an app's web view built on WebKit adds its name to it. */
const SAFARI = /Version\/(\d+)\S* (?:Mobile\/\S+ )?Safari\/\S+$/;
/** Chrome and Firefox put Add to Home Screen in their share menu on iOS and iPadOS 16.4 and later. Edge does not say that it does. */
const IOS_SHARE_BROWSERS = /CriOS|FxiOS/;

/**
 * The browsers that install a site by hand, with no `beforeinstallprompt` to ask with: `ios` for iPhone and iPad,
 * `mac` for Safari 17 and later (Add to Dock). Null for every other browser.
 */
export function installSteps(userAgent: string, maxTouchPoints: number) {
  const safari = SAFARI.exec(userAgent);
  const mac = /Macintosh/.test(userAgent);
  // An iPad asks for the desktop site as a Mac, and only its touch screen tells them apart.
  if (/iPhone|iPad|iPod/.test(userAgent) || (mac && maxTouchPoints > 1)) {
    if (safari) return "ios";
    if (!IOS_SHARE_BROWSERS.test(userAgent)) return null;
    const version = /OS (\d+)_(\d+)/.exec(userAgent);
    const [major, minor] = version ? [Number(version[1]), Number(version[2])] : [Infinity, 0];
    return major > 16 || (major === 16 && minor >= 4) ? "ios" : null;
  }
  return mac && safari && Number(safari[1]) >= 17 ? "mac" : null;
}

/** Whether the page is running as an installed app. Browser only. */
export function isStandalone() {
  return (
    (typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches) ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
