"use client";

import { Analytics } from "@vercel/analytics/next";
import { countedPageView } from "@/utils/analytics-client";

export function WebAnalytics() {
  return <Analytics beforeSend={countedPageView} />;
}
