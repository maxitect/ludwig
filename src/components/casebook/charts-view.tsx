"use client";

import { useState } from "react";
import type { CasebookChartData } from "@/lib/data/casebook-charts";
import { ActivityChart } from "./activity-chart";
import { CategoryBars } from "./category-bars";
import { SpeedChart } from "./speed-chart";
import { TypeTiles } from "./type-tiles";
import { WeeklyLine } from "./weekly-line";

export default function ChartsView({
  charts,
  currentStreak,
}: {
  charts: CasebookChartData;
  currentStreak: number;
}) {
  const [category, setCategory] = useState<string | null>(null);
  const types = category
    ? charts.types.filter(({ categoryKey }) => categoryKey === category)
    : charts.types;
  const categoryName =
    charts.categories.find(({ key }) => key === category)?.name ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="flex flex-col [&>section]:flex-1 [&>section>ul]:mt-auto">
        <ActivityChart charts={charts} currentStreak={currentStreak} />
      </div>
      <div className="flex flex-col [&>section]:flex-1 [&>section>p]:mt-auto">
        <WeeklyLine charts={charts} />
      </div>
      <div className="flex flex-col gap-4 lg:col-span-2 lg:grid lg:grid-cols-[2fr_3fr]">
        <div className="flex flex-col [&>section]:flex-1 [&_ul]:flex-1 [&_ul]:justify-between">
          <CategoryBars categories={charts.categories} selected={category} onSelect={setCategory} />
        </div>
        <div className="flex flex-col [&>section]:flex-1 [&_ul.grid]:flex-1 [&_ul.grid]:auto-rows-fr [&_ul.grid>li:last-child:nth-child(odd)]:col-span-2">
          <TypeTiles types={types} categoryName={categoryName} />
        </div>
      </div>
      <div className="lg:col-span-2">
        <SpeedChart difficulties={charts.difficulties} />
      </div>
    </div>
  );
}
