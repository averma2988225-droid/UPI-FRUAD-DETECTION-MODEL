import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";

interface TrendChartProps {
  data: { hour: string; total: number; flagged: number; rate: number }[];
}

export function TrendChart({ data }: TrendChartProps) {
  return (
    <div className="bg-card rounded-xl shadow-[0_1px_3px_0_rgba(0,0,0,0.06)] p-5">
      <h3 className="font-semibold text-sm mb-4">Fraud Rate Trend (24h)</h3>
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="fraudGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="hsl(0, 72%, 51%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="totalGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(220, 25%, 14%)" stopOpacity={0.1} />
                <stop offset="100%" stopColor="hsl(220, 25%, 14%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 90%)" vertical={false} />
            <XAxis dataKey="hour" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={3} />
            <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip
              contentStyle={{
                background: 'hsl(0, 0%, 100%)',
                border: '1px solid hsl(220, 13%, 90%)',
                borderRadius: '8px',
                fontSize: '12px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}
            />
            <Area type="monotone" dataKey="total" stroke="hsl(220, 25%, 14%)" fill="url(#totalGrad)" strokeWidth={1.5} name="Total" />
            <Area type="monotone" dataKey="flagged" stroke="hsl(0, 72%, 51%)" fill="url(#fraudGrad)" strokeWidth={2} name="Flagged" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
