import { Flame, Shield, Swords, Timer, TrendingUp, Trophy } from 'lucide-react';
import type { OverviewStats } from '../lib/analytics';
import { formatDuration } from '../lib/dotaConstants';
import type { WinLoss } from '../types/dota';

interface OverviewCardsProps {
  stats: OverviewStats;
  allTimeWl: WinLoss;
  rollingDays: number;
}

export function OverviewCards({ stats, allTimeWl, rollingDays }: OverviewCardsProps) {
  const allTimeTotal = allTimeWl.win + allTimeWl.lose;
  const allTimeWr = allTimeTotal > 0 ? (allTimeWl.win / allTimeTotal) * 100 : stats.winRate;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Winrate ({rollingDays} Tage)</span>
          <Trophy className="h-4 w-4 text-amber-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            className={`text-2xl font-bold ${
              allTimeWr >= 50 ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {allTimeWr.toFixed(1)}%
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {allTimeWl.win}W – {allTimeWl.lose}L ({allTimeTotal.toLocaleString('de-DE')} Spiele)
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Letzte {stats.recent20Games} Spiele</span>
          <TrendingUp className="h-4 w-4 text-sky-400" />
        </div>
        <div className="mt-2 text-2xl font-bold text-slate-100">
          <span className={stats.recent20WinRate >= 50 ? 'text-emerald-400' : 'text-rose-400'}>
            {stats.recent20WinRate.toFixed(1)}%
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          {stats.recent20Wins}W – {stats.recent20Games - stats.recent20Wins}L
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Aktuelle Streak</span>
          <Flame
            className={`h-4 w-4 ${
              stats.currentStreak.type === 'win' ? 'text-emerald-400' : 'text-rose-400'
            }`}
          />
        </div>
        <div className="mt-2 text-2xl font-bold">
          <span
            className={
              stats.currentStreak.type === 'win' ? 'text-emerald-400' : 'text-rose-400'
            }
          >
            {stats.currentStreak.count}
            {stats.currentStreak.type === 'win' ? 'W' : 'L'}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Beste Win-Streak: <span className="text-slate-200">{stats.bestWinStreak}W</span>
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Ø KDA</span>
          <Swords className="h-4 w-4 text-rose-400" />
        </div>
        <div className="mt-2 text-2xl font-bold text-slate-100">{stats.avgKda.toFixed(2)}</div>
        <p className="mt-1 text-xs text-slate-400">
          {stats.avgKills.toFixed(1)} / {stats.avgDeaths.toFixed(1)} / {stats.avgAssists.toFixed(1)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Ø GPM / XPM</span>
          <Timer className="h-4 w-4 text-amber-300" />
        </div>
        <div className="mt-2 text-2xl font-bold text-slate-100">
          {stats.avgGpm !== null ? Math.round(stats.avgGpm) : '—'}
          <span className="text-base font-normal text-slate-500"> / </span>
          {stats.avgXpm !== null ? Math.round(stats.avgXpm) : '—'}
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Ø Dauer: {formatDuration(stats.avgDuration)}
        </p>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>Radiant / Dire</span>
          <Shield className="h-4 w-4 text-emerald-400" />
        </div>
        <div className="mt-2 flex items-baseline gap-2 text-lg font-bold">
          <span className="text-emerald-400">{stats.radiant.winRate.toFixed(0)}%</span>
          <span className="text-slate-600">/</span>
          <span className="text-rose-400">{stats.dire.winRate.toFixed(0)}%</span>
        </div>
        <p className="mt-1 text-xs text-slate-400">
          Rad {stats.radiant.games} · Dire {stats.dire.games}
        </p>
      </div>
    </div>
  );
}
