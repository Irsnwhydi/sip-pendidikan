"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatNumber } from "@/lib/format";

export const CHART_COLORS = ["rgb(10 107 173)", "rgb(58 122 28)", "rgb(217 154 0)", "rgb(0 160 233)", "rgb(30 58 95)", "rgb(200 16 46)"];

export default function DonutChart({ data, height = 280 }: { data: { name: string; value: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="80%" paddingAngle={2}>
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip formatter={(v) => formatNumber(Number(v))} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
