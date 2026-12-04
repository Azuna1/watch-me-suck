import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { BucketStat, RollingTrendPoint } from '../lib/analytics';

interface ChartsSectionProps {
  trend: RollingTrendPoint[];
  durationBuckets: BucketStat[];
  partyBuckets: BucketStat[];
  rollingDays: number;
}

export function ChartsSection({
  trend,
  durationBuckets,
  partyBuckets,
  rollingDays,
}: ChartsSectionProps) {
  const hasGpm = trend.some((p) => p.gpm !== null);

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-100">
            Formkurve (Rollierende 10-Spiele-Winrate)
          </h3>
          <p className="text-xs text-slate-400">
            Alle {trend.length} Spiele der letzten {rollingDays} Tage in chronologischer Reihenfolge
          </p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="winRateGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                dataKey="index"
                stroke="#64748b"
                fontSize={11}
                minTickGap={24}
                tickFormatter={(v) => `#${v}`}
              />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                labelFormatter={(label) => `Spiel #${label}`}
                formatter={(value: number) => [`${value.toFixed(1)}%`, 'Winrate (10er)']}
              />
              <ReferenceLine y={50} stroke="#64748b" strokeDasharray="4 4" />
              <Area
                type="monotone"
                dataKey="rollingWinRate"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#winRateGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-100">
            {hasGpm ? 'GPM & XPM Verlauf' : 'KDA Verlauf'}
          </h3>
          <p className="text-xs text-slate-400">
            {hasGpm
              ? 'Gold pro Minute (Amber) und XP pro Minute (Sky)'
              : 'Kill/Death/Assist-Ratio pro Match'}
          </p>
        </div>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {hasGpm ? (
              <LineChart data={trend} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="index"
                  stroke="#64748b"
                  fontSize={11}
                  minTickGap={24}
                  tickFormatter={(v) => `#${v}`}
                />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  labelFormatter={(label) => `Spiel #${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="gpm"
                  name="GPM"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey="xpm"
                  name="XPM"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              </LineChart>
            ) : (
              <LineChart data={trend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="index"
                  stroke="#64748b"
                  fontSize={11}
                  minTickGap={24}
                  tickFormatter={(v) => `#${v}`}
                />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                  labelFormatter={(label) => `Spiel #${label}`}
                />
                <Line
                  type="monotone"
                  dataKey="kda"
                  name="KDA"
                  stroke="#f43f5e"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-100">Winrate nach Spieldauer</h3>
          <p className="text-xs text-slate-400">Early-Game vs. Late-Game Stärke</p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={durationBuckets} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value: number, _name, item) => [
                  `${value.toFixed(1)}% (${item.payload.wins}/${item.payload.games})`,
                  'Winrate',
                ]}
              />
              <ReferenceLine y={50} stroke="#64748b" strokeDasharray="4 4" />
              <Bar dataKey="winRate" radius={[6, 6, 0, 0]}>
                {durationBuckets.map((b) => (
                  <Cell
                    key={b.label}
                    fill={b.games === 0 ? '#334155' : b.winRate >= 50 ? '#10b981' : '#f43f5e'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-100">Winrate nach Gruppengröße</h3>
          <p className="text-xs text-slate-400">Solo vs. Party Performance</p>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={partyBuckets} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#64748b" fontSize={11} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
                formatter={(value: number, _name, item) => [
                  `${value.toFixed(1)}% (${item.payload.wins}/${item.payload.games})`,
                  'Winrate',
                ]}
              />
              <ReferenceLine y={50} stroke="#64748b" strokeDasharray="4 4" />
              <Bar dataKey="winRate" radius={[6, 6, 0, 0]}>
                {partyBuckets.map((b) => (
                  <Cell
                    key={b.label}
                    fill={b.games === 0 ? '#334155' : b.winRate >= 50 ? '#38bdf8' : '#f43f5e'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
