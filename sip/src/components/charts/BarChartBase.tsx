"use client";

import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/lib/format";

export interface ChartSeries { key: string; label: string; color: string; stackId?: string }

const TICK = { fontSize: 12, fill: "rgb(71 90 110)" };

/** Wrapper bar chart seragam (tooltip, legenda, format id-ID). Dasar untuk grafik modul lain. */
export default function BarChartBase({ data, xKey, series, height = 280 }: { data: object[]; xKey: string; series: ChartSeries[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgb(217 227 237)" vertical={false} />
        <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={false} interval={0} tickFormatter={(v: string) => String(v).replace(/^Pontianak /, "")} />
        <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatNumber(v)} width={56} />
        <Tooltip formatter={(v) => formatNumber(Number(v))} cursor={{ fill: "rgb(234 240 246)" }} />
        {series.length > 1 && <Legend />}
        {series.map((s) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} stackId={s.stackId} radius={[4, 4, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}
