import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";

interface FraudTypePieProps {
  data: { type: string; value: number }[];
}

const COLORS = [
  'hsl(0, 72%, 51%)',
  'hsl(35, 92%, 50%)',
  'hsl(220, 25%, 14%)',
  'hsl(142, 71%, 45%)',
  'hsl(210, 16%, 62%)',
  'hsl(280, 60%, 50%)',
];

export function FraudTypePie({ data }: FraudTypePieProps) {
  return (
    <div className="bg-card rounded-xl shadow-[0_1px_3px_0_rgba(0,0,0,0.06)] p-5">
      <h3 className="font-semibold text-sm mb-4">Fraud Type Distribution</h3>
      <div className="h-[240px] flex items-center">
        {data.length > 0 ? (
          <>
            <div className="w-1/2 h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="value"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={80}
                    strokeWidth={2}
                    stroke="hsl(0, 0%, 100%)"
                  >
                    {data.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: 'hsl(0, 0%, 100%)',
                      border: '1px solid hsl(220, 13%, 90%)',
                      borderRadius: '8px',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 space-y-2">
              {data.map((item, i) => (
                <div key={item.type} className="flex items-center gap-2 text-xs">
                  <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="text-muted-foreground truncate">{item.type}</span>
                  <span className="ml-auto font-mono font-medium tabular-nums">{item.value}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-center text-sm text-muted-foreground">
            Fraud categories will appear as flagged transactions stream in.
          </div>
        )}
      </div>
    </div>
  );
}
