import { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { formatRelativeDate } from '../lib/dotaConstants';
import type { HeroInfo, PlayerHeroStats } from '../types/dota';
import { HeroAvatar } from './HeroAvatar';

interface HeroesTableProps {
  heroes: PlayerHeroStats[];
  heroMap: Record<number, HeroInfo>;
}

type SortKey = 'games' | 'winRate' | 'last_played';

export function HeroesTable({ heroes, heroMap }: HeroesTableProps) {
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('games');
  const [minGames, setMinGames] = useState(1);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return heroes
      .filter((h) => h.games >= minGames)
      .filter((h) => {
        if (!q) return true;
        const name = heroMap[h.hero_id]?.localized_name.toLowerCase() ?? '';
        return name.includes(q);
      })
      .map((h) => ({
        ...h,
        winRate: h.games > 0 ? (h.win / h.games) * 100 : 0,
      }))
      .sort((a, b) => {
        if (sortBy === 'winRate') return b.winRate - a.winRate || b.games - a.games;
        if (sortBy === 'last_played') return b.last_played - a.last_played;
        return b.games - a.games;
      });
  }, [heroes, heroMap, query, sortBy, minGames]);

  const maxGames = Math.max(1, ...heroes.map((h) => h.games));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70">
      <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Hero-Statistiken</h3>
          <p className="text-xs text-slate-400">{rows.length} gespielte Heroes</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Hero suchen..."
              className="w-44 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none"
            />
          </div>

          <select
            value={minGames}
            onChange={(e) => setMinGames(Number(e.target.value))}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none"
          >
            <option value={1}>Min. 1 Spiel</option>
            <option value={5}>Min. 5 Spiele</option>
            <option value={10}>Min. 10 Spiele</option>
            <option value={25}>Min. 25 Spiele</option>
          </select>

          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-300">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="bg-transparent text-xs focus:outline-none"
            >
              <option value="games" className="bg-slate-900">Meiste Spiele</option>
              <option value="winRate" className="bg-slate-900">Beste Winrate</option>
              <option value="last_played" className="bg-slate-900">Zuletzt gespielt</option>
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Hero</th>
              <th className="px-3 py-3">Spiele</th>
              <th className="px-3 py-3">Winrate</th>
              <th className="px-3 py-3">Bilanz</th>
              <th className="px-4 py-3 text-right">Zuletzt gespielt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {rows.slice(0, 60).map((h) => {
              const hero = heroMap[h.hero_id];
              return (
                <tr key={h.hero_id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <HeroAvatar hero={hero} heroId={h.hero_id} size="sm" />
                      <div>
                        <div className="font-medium text-slate-100">
                          {hero?.localized_name ?? `Hero #${h.hero_id}`}
                        </div>
                        {hero?.roles && hero.roles.length > 0 && (
                          <div className="text-[11px] text-slate-500">
                            {hero.roles.slice(0, 3).join(' · ')}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-semibold text-slate-100">{h.games}</div>
                    <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${Math.max(4, (h.games / maxGames) * 100)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div
                      className={`font-semibold ${
                        h.winRate >= 50 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {h.winRate.toFixed(1)}%
                    </div>
                    <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${
                          h.winRate >= 50 ? 'bg-emerald-500' : 'bg-rose-500'
                        }`}
                        style={{ width: `${Math.min(100, h.winRate)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-300">
                    <span className="text-emerald-400">{h.win}W</span> –{' '}
                    <span className="text-rose-400">{h.games - h.win}L</span>
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-400">
                    {h.last_played ? formatRelativeDate(h.last_played) : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
