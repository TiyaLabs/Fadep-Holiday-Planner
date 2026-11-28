"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";

const COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

interface BudgetChartProps {
  data: { name: string; value: number }[];
}

export function BudgetChart({ data }: BudgetChartProps) {
  if (data.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-muted-foreground text-sm text-center px-4 rounded-xl bg-surface-panel border border-dashed border-border">
        Belum ada pengeluaran tercatat. Catat pengeluaran pertama untuk melihat proporsi per kategori.
      </div>
    );
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={84}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell
                key={entry.name}
                fill={COLORS[index % COLORS.length]}
                stroke="var(--card)"
                strokeWidth={2}
              />
            ))}
          </Pie>
          <Tooltip
            formatter={(value) =>
              `Rp ${Number(value ?? 0).toLocaleString("id-ID")}`
            }
            contentStyle={{
              borderRadius: "10px",
              border: "1px solid var(--border)",
              backgroundColor: "var(--card)",
              color: "var(--foreground)",
            }}
          />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
