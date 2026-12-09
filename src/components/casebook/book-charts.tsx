"use client";

import dynamic from "next/dynamic";
import { Walker } from "@/components/brand";

const BookChart = dynamic(() => import("./book-charts-view"), {
  ssr: false,
  loading: () => <Walker />,
});

/** One of T234's charts on a page of the book, from the same D3 chunk as the dashboard's. */
export function BookCharts(props: React.ComponentProps<typeof BookChart>) {
  return <BookChart {...props} />;
}
