import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Flame,
  Minus,
  Swords,
  Timer,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { calcKda, computeHeroTrend, didPlayerWin } from '../lib/analytics';
import { formatDuration } from '../lib/dotaConstants';
import type { HeroInfo, PlayerHeroStats, PlayerMatch } from '../types/dota';
import { HeroAvatar } from './HeroAvatar';

interface HeroTrendPanelProps {
  heroes: PlayerHeroStats[];
  matches: PlayerMatch[];
  heroMap: Record<number, HeroInfo>;
  selectedHeroId: number | null;
  onSelectHero: (heroId: number) => void;
  onSelectMatch: (match: PlayerMatch) => void;
  rollingDays: number;
}

function DeltaBadge({ value, suffix = '', decimals = 1 }: { value: number; suffix?: string; decimals?: number }) {
  if (Math.abs(value) < 0.05) {
    return (
      <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400">
        <Minus className="h-3 w-3" /> 0{suffix}
      </span>
    );
  }
  const positive = value > 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${
        positive ? 'text-emerald-400' : 'text-rose-400'
      }`}
    >
      {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
      {positive ? '+' : ''}
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}

export function HeroTrendPanel({
  heroes,
  matches,
  heroMap,
  selectedHeroId,
  onSelectHero,
  onSelectMatch,
  rollingDays,
}: HeroTrendPanelProps) {
  const [metricView, setMetricView] = useState<'kda' | 'farm'>('kda');

  // Available heroes sorted by games in the match window (fallback to heroes list)
  const heroOptions = useMemo(() => {
    const counts = new Map<number, number>();
    for (const m of matches) {
      counts.set(m.hero_id, (counts.get(m.hero_id) ?? 0) + 1);
    }
    const ids = new Set<number>([...counts.keys(), ...heroes.map((h) => h.hero_id)]);
    return [...ids]
      .map((heroId) => ({
        heroId,
        games: counts.get(heroId) ?? heroes.find((h) => h.hero_id === heroId)?.games ?? 0,
        name: heroMap[heroId]?.localized_name ?? `Hero #${heroId}`,
      }))
      .filter((h) => h.games > 0)
      .sort((a, b) => b.games - a.games);
  }, [matches, heroes, heroMap]);

  const activeHeroId =
    selectedHeroId && heroOptions.some((h) => h.heroId === selectedHeroId)
      ? selectedHeroId
      : (heroOptions[0]?.heroId ?? null);

  const analysis = useMemo(
    () => (activeHeroId !== null ? computeHeroTrend(matches, activeHeroId) : null),
    [matches, activeHeroId]
  );

  if (activeHeroId === null || !analysis) {
    return (
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-6 text-center text-xs text-slate-400">
        Keine Hero-Matches im aktuellen Zeitraum vorhanden.
      </div>
    );
  }

  const activeHero = heroMap[activeHeroId];
  const heroName = activeHero?.localized_name ?? `Hero #${activeHeroId}`;
  const hasGpm = analysis.points.some((p) => p.gpm !== null);
  const split = analysis.earlyVsRecent;

  return (
    <div className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      {/* Header & Hero Picker */}
      <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <HeroAvatar hero={activeHero} heroId={activeHeroId} size="md" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-100">
                {heroName} — Lernkurve & Trends
              </h3>
              {split && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
                    split.winRateDelta >= 0
                      ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
                      : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
                  }`}
                >
                  {split.winRateDelta >= 0 ? (
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" />
                  )}
                  Lernkurve: {split.winRateDelta >= 0 ? '+' : ''}
                  {split.winRateDelta.toFixed(1)}% WR
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {analysis.totalGames} Spiele in den letzten {rollingDays} Tagen
              {activeHero?.roles?.length ? ` · ${activeHero.roles.slice(0, 3).join(' · ')}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs text-slate-400" htmlFor="hero-trend-select">
            Hero wählen:
          </label>
          <select
            id="hero-trend-select"
            value={activeHeroId}
            onChange={(e) => onSelectHero(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-100 focus:border-rose-500 focus:outline-none"
          >
            {heroOptions.map((opt) => (
              <option key={opt.heroId} value={opt.heroId} className="bg-slate-900">
                {opt.name} ({opt.games})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick-pick top played heroes */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-slate-500">Top Heroes:</span>
        {heroOptions.slice(0, 8).map((opt) => (
          <button
            key={opt.heroId}
            type="button"
            onClick={() => onSelectHero(opt.heroId)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              opt.heroId === activeHeroId
                ? 'border-rose-500/60 bg-rose-500/15 text-rose-200'
                : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-slate-100'
            }`}
          >
            <span>{opt.name}</span>
            <span className="text-[10px] text-slate-400">{opt.games}</span>
          </button>
        ))}
      </div>

      {/* Hero KPI strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Winrate</span>
            <Trophy className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span
              className={`text-xl font-bold ${
                analysis.winRate >= 50 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {analysis.winRate.toFixed(1)}%
            </span>
            {split && <DeltaBadge value={split.winRateDelta} suffix="%" />}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {analysis.wins}W – {analysis.losses}L
            {split ? ` · ${split.earlyWinRate.toFixed(0)}% → ${split.recentWinRate.toFixed(0)}%` : ''}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Ø KDA</span>
            <Swords className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-100">{analysis.avgKda.toFixed(2)}</span>
            {split && <DeltaBadge value={split.kdaDelta} decimals={2} />}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {analysis.avgKills.toFixed(1)} / {analysis.avgDeaths.toFixed(1)} /{' '}
            {analysis.avgAssists.toFixed(1)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Ø GPM / XPM</span>
            <TrendingUp className="h-3.5 w-3.5 text-amber-300" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-100">
              {analysis.avgGpm !== null ? Math.round(analysis.avgGpm) : '—'}
              <span className="text-sm font-normal text-slate-500"> / </span>
              {analysis.avgXpm !== null ? Math.round(analysis.avgXpm) : '—'}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {split && split.gpmDelta !== null ? (
              <span className="inline-flex items-center gap-1">
                GPM-Trend: <DeltaBadge value={split.gpmDelta} decimals={0} />
              </span>
            ) : (
              'GPM / XPM Schnitt'
            )}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Ø Schaden & Dauer</span>
            <Timer className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <div className="mt-1.5 text-xl font-bold text-slate-100">
            {analysis.avgHeroDamage !== null
              ? `${(analysis.avgHeroDamage / 1000).toFixed(1)}k`
              : '—'}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Ø Dauer: {formatDuration(analysis.avgDuration)}
          </p>
        </div>

        <div className="rounded-lg border border-slate-800/90 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Streak</span>
            <Flame
              className={`h-3.5 w-3.5 ${
                analysis.currentStreak.type === 'win' ? 'text-emerald-400' : 'text-rose-400'
              }`}
            />
          </div>
          <div className="mt-1.5 text-xl font-bold">
            <span
              className={
                analysis.currentStreak.type === 'win' ? 'text-emerald-400' : 'text-rose-400'
              }
            >
              {analysis.currentStreak.count}
              {analysis.currentStreak.type === 'win' ? 'W' : 'L'}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Beste Win-Streak: <span className="text-slate-200">{analysis.bestWinStreak}W</span>
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-800/90 bg-slate-950/50 p-4">
          <div className="mb-3">
            <h4 className="text-xs font-semibold text-slate-100">
              Lernkurve: Winrate über Spiele ({heroName})
            </h4>
            <p className="text-[11px] text-slate-400">
              Rollierende {analysis.rollingWindow}-Spiele-Winrate (Grün) vs. kumulative Winrate
              (Blau gestrichelt)
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={analysis.points}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="heroWrGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis
                  dataKey="gameNumber"
                  stroke="#64748b"
                  fontSize={11}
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
                  labelFormatter={(label, payload) => {
                    const pt = payload?.[0]?.payload as { won?: boolean } | undefined;
                    return `Spiel #${label} · ${pt?.won ? 'Sieg' : 'Niederlage'}`;
                  }}
                  formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                />
                <ReferenceLine y={50} stroke="#64748b" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="rollingWinRate"
                  name={`Rollierend (${analysis.rollingWindow}er)`}
                  stroke="#10b981"
                  strokeWidth={2}
                  fill="url(#heroWrGrad)"
                />
                <Line
                  type="monotone"
                  dataKey="cumulativeWinRate"
                  name="Kumulativ"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  strokeDasharray="5 3"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800/90 bg-slate-950/50 p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-slate-100">
                {metricView === 'kda' ? `KDA-Entwicklung (${heroName})` : `GPM & XPM (${heroName})`}
              </h4>
              <p className="text-[11px] text-slate-400">
                {metricView === 'kda'
                  ? `Geglättete ${analysis.rollingWindow}-Spiele-KDA (Rose) & Einzelmatches`
                  : 'Gold pro Minute (Amber) und XP pro Minute (Sky)'}
              </p>
            </div>

            {hasGpm && (
              <div className="inline-flex rounded-md border border-slate-800 bg-slate-900 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setMetricView('kda')}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    metricView === 'kda'
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  KDA
                </button>
                <button
                  type="button"
                  onClick={() => setMetricView('farm')}
                  className={`rounded px-2 py-0.5 font-medium transition ${
                    metricView === 'farm'
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  GPM / XPM
                </button>
              </div>
            )}
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {metricView === 'kda' || !hasGpm ? (
                <LineChart
                  data={analysis.points}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="gameNumber"
                    stroke="#64748b"
                    fontSize={11}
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
                    labelFormatter={(label, payload) => {
                      const pt = payload?.[0]?.payload as
                        | { kills?: number; deaths?: number; assists?: number }
                        | undefined;
                      return `Spiel #${label} · ${pt?.kills ?? 0}/${pt?.deaths ?? 0}/${pt?.assists ?? 0}`;
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="kda"
                    name="Match-KDA"
                    stroke="#475569"
                    strokeWidth={1.25}
                    dot={{ r: 2, fill: '#94a3b8' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rollingKda"
                    name={`Ø KDA (${analysis.rollingWindow}er)`}
                    stroke="#f43f5e"
                    strokeWidth={2.5}
                    dot={false}
                  />
                </LineChart>
              ) : (
                <LineChart
                  data={analysis.points}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="gameNumber"
                    stroke="#64748b"
                    fontSize={11}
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
                    dataKey="rollingGpm"
                    name={`Ø GPM (${analysis.rollingWindow}er)`}
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="gpm"
                    name="GPM"
                    stroke="#b45309"
                    strokeWidth={1}
                    dot={false}
                    connectNulls
                  />
                  <Line
                    type="monotone"
                    dataKey="xpm"
                    name="XPM"
                    stroke="#38bdf8"
                    strokeWidth={1.75}
                    dot={false}
                    connectNulls
                  />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent matches on this hero */}
      {analysis.matches.length > 0 && (
        <div className="rounded-lg border border-slate-800/90 bg-slate-950/40">
          <div className="border-b border-slate-800/80 px-4 py-2.5 text-xs font-semibold text-slate-200">
            Letzte Spiele mit {heroName} (Klick für 5v5-Details)
          </div>
          <div className="divide-y divide-slate-800/60">
            {analysis.matches.slice(0, 6).map((m) => {
              const won = didPlayerWin(m);
              const kda = calcKda(m.kills, m.deaths, m.assists);
              return (
                <button
                  key={m.match_id}
                  type="button"
                  onClick={() => onSelectMatch(m)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-xs transition hover:bg-slate-800/40"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`inline-flex w-16 justify-center rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                        won
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-rose-500/15 text-rose-400'
                      }`}
                    >
                      {won ? 'Sieg' : 'Loss'}
                    </span>
                    <span className="font-medium text-slate-100">
                      {m.kills} / <span className="text-rose-400">{m.deaths}</span> / {m.assists}
                    </span>
                    <span className="text-slate-400">({kda.toFixed(2)} KDA)</span>
                  </div>
                  <div className="flex items-center gap-4 text-slate-400">
                    {typeof m.gold_per_min === 'number' && (
                      <span className="hidden sm:inline">
                        <span className="text-amber-300">{m.gold_per_min}</span>
                        {' / '}
                        <span className="text-sky-300">{m.xp_per_min ?? '—'}</span>
                      </span>
                    )}
                    <span className="font-mono">{formatDuration(m.duration)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
