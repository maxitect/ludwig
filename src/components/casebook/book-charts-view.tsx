"use client";

import { useSyncExternalStore } from "react";
import { TYPES_PER_PAGE } from "@/config/casebook";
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
  page = 0,
}: {
  chart: BookChartKey;
  charts: CasebookChartData;
  currentStreak: number;
  /** For the types, which page of them: a page holds `TYPES_PER_PAGE`, so it never needs T234's "Show all". */
  page?: number;
}) {
  const category = useSyncExternalStore(subscribe, () => picked, () => null);
  if (chart === "weekly") return <WeeklyLine charts={charts} layout="page" />;
  if (chart === "activity") return <ActivityChart charts={charts} currentStreak={currentStreak} layout="page" />;
  if (chart === "kinds") return <CategoryBars categories={charts.categories} selected={category} onSelect={pick} layout="page" />;
  if (chart === "types") {
    const types = category ? charts.types.filter(({ categoryKey }) => categoryKey === category) : charts.types;
    const name = charts.categories.find(({ key }) => key === category)?.name ?? null;
    const onPage = types.slice(page * TYPES_PER_PAGE, (page + 1) * TYPES_PER_PAGE);
    if (page > 0 && onPage.length === 0) return <p className="mt-4">No more types in {name ?? "this category"}.</p>;
    const last = (page + 1) * TYPES_PER_PAGE >= types.length;
    return <TypeTiles types={onPage} categoryName={name} footnote={last} />;
  }
  return <SpeedChart difficulties={charts.difficulties} />;
}
