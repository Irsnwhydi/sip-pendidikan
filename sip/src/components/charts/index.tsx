"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Grafik dimuat malas agar bundel awal ringan. */
const fallback = () => <Skeleton className="h-64 w-full" />;
export const BarChartBase = dynamic(() => import("./BarChartBase"), { ssr: false, loading: fallback });
export const LineChartBase = dynamic(() => import("./LineChartBase"), { ssr: false, loading: fallback });
export const DonutChart = dynamic(() => import("./DonutChart"), { ssr: false, loading: fallback });
export type { ChartSeries } from "./BarChartBase";

export const COLORS = {
  c1: "rgb(10 107 173)", c2: "rgb(58 122 28)", c3: "rgb(217 154 0)", c4: "rgb(0 160 233)", c5: "rgb(30 58 95)", c6: "rgb(200 16 46)",
};
