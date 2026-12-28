import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type {
  DistributionSlice,
  TrendPoint,
  TypeVolumePoint,
} from "../data/mock";

// Recharts's tooltip styles want inline styles; centralize so all three
// charts agree.
const TOOLTIP_STYLE: React.CSSProperties = {
  background: "oklch(0.18 0.035 265)",
  border: "1px solid oklch(1 0 0 / 0.1)",
  borderRadius: 12,
  fontSize: 12,
};
const AXIS_COLOR = "oklch(0.68 0.03 260)";
const GRID_COLOR = "oklch(1 0 0 / 0.05)";

export function TrendChart({ data }: { data: TrendPoint[] }) {
  return (
    <ResponsiveContainer>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id="trend-verified" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.68 0.19 265)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="oklch(0.68 0.19 265)" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="trend-fakes" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="oklch(0.65 0.24 25)" stopOpacity={0.5} />
            <stop offset="100%" stopColor="oklch(0.65 0.24 25)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
        <XAxis dataKey="day" stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Area
          type="monotone"
          dataKey="verified"
          stroke="oklch(0.68 0.19 265)"
          fill="url(#trend-verified)"
          strokeWidth={2}
        />
        <Area
          type="monotone"
          dataKey="fakes"
          stroke="oklch(0.65 0.24 25)"
          fill="url(#trend-fakes)"
          strokeWidth={2}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function DistributionChart({ data }: { data: DistributionSlice[] }) {
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={data} innerRadius={55} outerRadius={85} dataKey="value" stroke="none">
          {data.map((slice) => (
            <Cell key={slice.name} fill={slice.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={TOOLTIP_STYLE} />
      </PieChart>
    </ResponsiveContainer>
  );
}

export function VolumeByTypeChart({ data }: { data: TypeVolumePoint[] }) {
  return (
    <ResponsiveContainer>
      <BarChart data={data}>
        <CartesianGrid stroke={GRID_COLOR} vertical={false} />
        <XAxis dataKey="type" stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
        <YAxis stroke={AXIS_COLOR} fontSize={11} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={TOOLTIP_STYLE} />
        <Bar dataKey="count" fill="oklch(0.62 0.22 300)" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
