import { SpeedInsights } from "@vercel/speed-insights/next";
import type { Metadata, Viewport } from "next";
import { ConsentBanner } from "@/components/shell/consent-banner";
import { JourneyTracker } from "@/components/shell/journey-tracker";
import { LandingTracker } from "@/components/shell/landing-tracker";
import { LaunchOriginTracker } from "@/components/shell/launch-origin-tracker";
import { InstallWatcher } from "@/components/shell/install-watcher";
import { OfflineSync } from "@/components/shell/offline-sync";
import { SavedMarks } from "@/components/shell/saved-marks";
import { InitScript } from "@/components/shell/init-script";
import { ServiceWorkerRegistration } from "@/components/shell/service-worker-registration";
import { WebAnalytics } from "@/components/shell/web-analytics";
import { BLUESKY_URL } from "@/config/about";
import { fanSiteDescription, SITE_URL } from "@/config/site";
import { themeColors } from "@/config/theme-colors";
import { env } from "@/env";
import { caseOpenInitScript } from "@/utils/case-file-open";
import { flatDeskInitScript } from "@/utils/flat-desk";
import { installPromptInitScript } from "@/utils/install-prompt-init";
import { reduceMotionInitScript } from "@/utils/reduce-motion";
import { themeInitScript } from "@/utils/theme";
import { fontVariables } from "./fonts";
import "./globals.css";

const splashImages = [
  [440, 956, 3],
  [402, 874, 3],
  [430, 932, 3],
  [393, 852, 3],
  [428, 926, 3],
  [390, 844, 3],
  [375, 812, 3],
  [414, 896, 3],
  [414, 896, 2],
  [414, 736, 3],
  [375, 667, 2],
].flatMap(([width, height, ratio]) =>
  (["paper", "ink"] as const).map((scheme) => ({
    url: `/splash/${scheme}-${width}x${height}@${ratio}.jpg`,
    media: `(prefers-color-scheme: ${scheme === "ink" ? "dark" : "light"}) and (device-width: ${width}px) and (device-height: ${height}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: portrait)`,
  })),
);

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Ludwig.", template: "%s | Ludwig." },
  description: fanSiteDescription(
    "Reverse Chess, the Gear Puzzle, crosswords, ciphers and logic puzzles, in the style of the show.",
  ),
  openGraph: { siteName: "Ludwig.", type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  verification: { google: env.GOOGLE_SITE_VERIFICATION },
  appleWebApp: { capable: true, title: "Ludwig.", startupImage: splashImages },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: themeColors.paper },
    { media: "(prefers-color-scheme: dark)", color: themeColors.ink },
  ],
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={fontVariables}
      data-analytics={env.VERCEL_ENV === "production" ? "on" : undefined}
      suppressHydrationWarning
    >
      <head>
        <link rel="me" href={BLUESKY_URL} />
        <InitScript html={themeInitScript} />
        <InitScript html={reduceMotionInitScript} />
        <InitScript html={flatDeskInitScript} />
        <InitScript html={caseOpenInitScript} />
        <InitScript html={installPromptInitScript} />
      </head>
      <body className="group/body flex min-h-dvh flex-col">
        {children}
        <InstallWatcher />
        <LaunchOriginTracker />
        <LandingTracker />
        <JourneyTracker />
        <ConsentBanner />
        {process.env.NODE_ENV === "production" && <ServiceWorkerRegistration />}
        <OfflineSync />
        <SavedMarks />
        {env.VERCEL_ENV === "production" && (
          <>
            <WebAnalytics />
            <SpeedInsights />
          </>
        )}
      </body>
    </html>
  );
}
