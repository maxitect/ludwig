"use client";

import { useSyncExternalStore } from "react";
import type { CasebookChartData } from "@/lib/data/casebook-charts";
import { ActivityChart } from "./activity-chart";
import { CategoryBars } from "./category-bars";
import { SpeedChart } from "./speed-chart";
import { TypeTiles } from "./type-tiles";
import { WeeklyLine } from "./weekly-line";

export type BookChartKey = "weekly" | "activity" | "kinds" | "types" | "speed";

/** The category picked on the categories page filters the types page, as on the dashboard, across two pages. */
let picked: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const pick = (key: string | null) => {
  picked = key;
  listeners.forEach((listener) => listener());
};

export default function BookChartsView({
  chart,
  charts,
  currentStreak,
}: {
  chart: BookChartKey;
  charts: CasebookChartData;
  currentStreak: number;
}) {
  const category = useSyncExternalStore(subscribe, () => picked, () => null);
  if (chart === "weekly") return <WeeklyLine charts={charts} layout="page" />;
  if (chart === "activity") return <ActivityChart charts={charts} currentStreak={currentStreak} layout="page" />;
  if (chart === "kinds") return <CategoryBars categories={charts.categories} selected={category} onSelect={pick} />;
  if (chart === "types") {
    const types = category ? charts.types.filter(({ categoryKey }) => categoryKey === category) : charts.types;
    const name = charts.categories.find(({ key }) => key === category)?.name ?? null;
    return <TypeTiles types={types} categoryName={name} />;
  }
  return <SpeedChart difficulties={charts.difficulties} />;
}
