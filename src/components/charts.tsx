"use client";

import { Bar, BarChart, CartesianGrid, Cell, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { rs, rsShort } from "@/lib/format";

const axis = { tickLine: false, axisLine: false, tick: { fill: "#55696a", fontSize: 12 } } as const;
const tip = { formatter: (v: unknown) => rs(Number(v)), cursor: { fill: "#0b4f4a0d" }, contentStyle: { borderRadius: 10, border: "1px solid #dbe4e2", fontSize: 13 } };

export function BarsChart({ data, bars, height = 280 }: { data: Record<string, string | number>[]; bars: { key: string; name: string; color: string }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 600, height }}>
      <BarChart data={data} barGap={2} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e6edeb" />
        <XAxis dataKey="label" {...axis} minTickGap={12} />
        <YAxis {...axis} width={68} tickFormatter={rsShort} />
        <Tooltip {...tip} />
        {bars.length > 1 && <Legend iconType="circle" iconSize={9} wrapperStyle={{ fontSize: 13 }} />}
        {bars.map((b) => <Bar key={b.key} dataKey={b.key} name={b.name} fill={b.color} radius={[4, 4, 0, 0]} maxBarSize={34} isAnimationActive={false} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Net result per month: teal above the line, red below it. */
export function ProfitLossChart({ data, height = 280 }: { data: { label: string; net: number }[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height} initialDimension={{ width: 600, height }}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#e6edeb" />
        <XAxis dataKey="label" {...axis} />
        <YAxis {...axis} width={68} tickFormatter={rsShort} />
        <Tooltip {...tip} />
        <ReferenceLine y={0} stroke="#8ba09e" />
        <Bar dataKey="net" name="Net profit or loss" radius={4} maxBarSize={34} isAnimationActive={false}>{data.map((d) => <Cell key={d.label} fill={d.net < 0 ? "#b3261e" : "#1f8d83"} />)}</Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RankBars({ rows }: { rows: { name: string; value: number; note?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-3">
      {rows.map((r) => (
        <li key={r.name} className="text-sm">
          <div className="flex justify-between gap-3"><span className="font-medium">{r.name}</span><span className="tabular-nums">{rs(r.value)}{r.note && <span className="ml-2 text-mute">{r.note}</span>}</span></div>
          <div className="mt-1 h-2 rounded-full bg-paper"><div className="h-full rounded-full bg-[#1f8d83]" style={{ width: `${Math.max(0, (r.value / max) * 100)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}
