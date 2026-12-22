/** Browsers on iOS and iPadOS that offer Add to Home Screen from their share menu (16.4 and later). */
const IOS_OTHER_BROWSERS = /CriOS|FxiOS|EdgiOS/;
/** Apps whose built-in browser says "Safari" but cannot add to the home screen. */
const IN_APP = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|GSA\/|Snapchat|Twitter/;

/**
 * The browsers that install a site by hand, with no `beforeinstallprompt` to ask with: `ios` for iPhone and iPad,
 * `mac` for Safari 17 and later (Add to Dock). Null for every other browser.
 */
export function installSteps(userAgent: string, maxTouchPoints: number) {
  if (IN_APP.test(userAgent)) return null;
  const mac = /Macintosh/.test(userAgent);
  // An iPad asks for the desktop site as a Mac, and only its touch screen tells them apart.
  if (/iPhone|iPad|iPod/.test(userAgent) || (mac && maxTouchPoints > 1)) {
    if (IOS_OTHER_BROWSERS.test(userAgent)) {
      const version = /OS (\d+)_(\d+)/.exec(userAgent);
      const [major, minor] = version ? [Number(version[1]), Number(version[2])] : [Infinity, 0];
      return major > 16 || (major === 16 && minor >= 4) ? "ios" : null;
    }
    return /Version\/.*Safari\//.test(userAgent) && !/OPiOS/.test(userAgent) ? "ios" : null;
  }
  const safari = /Version\/(\d+).*Safari\//.exec(userAgent);
  const chromium = /Chrome|Chromium|Edg|OPR/.test(userAgent);
  return mac && safari && !chromium && Number(safari[1]) >= 17 ? "mac" : null;
}
