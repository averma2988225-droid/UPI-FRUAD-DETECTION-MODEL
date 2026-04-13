import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

interface TopAccountsChartProps {
  data: { account: string; count: number }[];
}

export function TopAccountsChart({ data }: TopAccountsChartProps) {
  return (
    <div className="bg-card rounded-xl shadow-[0_1px_3px_0_rgba(0,0,0,0.06)] p-5">
      <h3 className="font-semibold text-sm mb-4">Top Flagged Accounts</h3>
      <div className="h-[240px]">
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 4, left: 0, bottom: 0 }}>
              <XAxis type="number" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="account" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={90} />
              <Tooltip
                contentStyle={{
                  background: 'hsl(0, 0%, 100%)',
                  border: '1px solid hsl(220, 13%, 90%)',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={24}>
                {data.map((_, i) => (
                  <Cell key={i} fill={i < 2 ? 'hsl(0, 72%, 51%)' : i < 4 ? 'hsl(35, 92%, 50%)' : 'hsl(220, 14%, 82%)'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-center text-sm text-muted-foreground">
            Waiting for flagged accounts to appear in the live CSV stream.
          </div>
        )}
      </div>
    </div>
  );
}
