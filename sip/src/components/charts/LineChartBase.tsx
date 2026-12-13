"use client";

import { Area, AreaChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/lib/format";
import type { ChartSeries } from "./BarChartBase";

const TICK = { fontSize: 12, fill: "rgb(71 90 110)" };

export default function LineChartBase({ data, xKey, series, height = 280, area = false }: { data: object[]; xKey: string; series: ChartSeries[]; height?: number; area?: boolean }) {
  const common = (
    <>
      <CartesianGrid strokeDasharray="3 3" stroke="rgb(217 227 237)" vertical={false} />
      <XAxis dataKey={xKey} tick={TICK} tickLine={false} axisLine={false} interval={0} tickFormatter={(v: string) => String(v).replace(/^Pontianak /, "")} />
      <YAxis tick={TICK} tickLine={false} axisLine={false} tickFormatter={(v: number) => formatNumber(v)} width={56} />
      <Tooltip formatter={(v) => formatNumber(Number(v))} />
      {series.length > 1 && <Legend />}
    </>
  );
  return (
    <ResponsiveContainer width="100%" height={height}>
      {area ? (
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {common}
          {series.map((s) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} fill={s.color} fillOpacity={0.15} strokeWidth={2} />)}
        </AreaChart>
      ) : (
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          {common}
          {series.map((s) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} />)}
        </LineChart>
      )}
    </ResponsiveContainer>
  );
}
