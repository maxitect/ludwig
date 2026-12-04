"use client";

import dynamic from "next/dynamic";
import { Walker } from "@/components/brand";

const ChartsView = dynamic(() => import("./charts-view"), {
  ssr: false,
  loading: () => (
    <div className="min-h-96 lg:min-h-[65.5rem]">
      <Walker />
    </div>
  ),
});

/** The only door to D3: the charts load in their own chunk, after the Casebook's tiles. */
export function CasebookCharts(props: React.ComponentProps<typeof ChartsView>) {
  return <ChartsView {...props} />;
}
