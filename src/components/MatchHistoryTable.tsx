import { useMemo, useState } from 'react';
import { ExternalLink, Filter, Search } from 'lucide-react';
import { DOTABUFF_MATCH_URL, OPENDOTA_MATCH_URL } from '../config';
import { calcKda, didPlayerWin, isRadiant } from '../lib/analytics';
import {
  formatDuration,
  formatRelativeDate,
  getGameModeName,
  getLobbyTypeName,
} from '../lib/dotaConstants';
import type { HeroInfo, PlayerMatch } from '../types/dota';
import { HeroAvatar } from './HeroAvatar';

interface MatchHistoryTableProps {
  matches: PlayerMatch[];
  heroMap: Record<number, HeroInfo>;
  onSelectMatch: (match: PlayerMatch) => void;
  compact?: boolean;
}

export function MatchHistoryTable({
  matches,
  heroMap,
  onSelectMatch,
  compact = false,
}: MatchHistoryTableProps) {
  const [heroQuery, setHeroQuery] = useState('');
  const [resultFilter, setResultFilter] = useState<'all' | 'win' | 'loss'>('all');
  const [lobbyFilter, setLobbyFilter] = useState<'all' | 'ranked' | 'unranked'>('all');
  const [visibleCount, setVisibleCount] = useState(compact ? 10 : 30);

  const filtered = useMemo(() => {
    const q = heroQuery.trim().toLowerCase();
    return matches.filter((m) => {
      const won = didPlayerWin(m);
      if (resultFilter === 'win' && !won) return false;
      if (resultFilter === 'loss' && won) return false;

      const isRanked = m.lobby_type === 7 || m.lobby_type === 6 || m.lobby_type === 14;
      if (lobbyFilter === 'ranked' && !isRanked) return false;
      if (lobbyFilter === 'unranked' && isRanked) return false;

      if (q) {
        const heroName = heroMap[m.hero_id]?.localized_name.toLowerCase() ?? '';
        const modeName = getGameModeName(m.game_mode).toLowerCase();
        const matchIdStr = String(m.match_id);
        if (!heroName.includes(q) && !modeName.includes(q) && !matchIdStr.includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [matches, heroMap, heroQuery, resultFilter, lobbyFilter]);

  const displayed = filtered.slice(0, visibleCount);

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70">
      <div className="flex flex-col gap-3 border-b border-slate-800 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            {compact ? 'Letzte Matches' : 'Match-Historie'}
          </h3>
          <p className="text-xs text-slate-400">
            {filtered.length} von {matches.length} Spielen · Klick auf ein Match für 5v5-Details
          </p>
        </div>

        {!compact && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={heroQuery}
                onChange={(e) => {
                  setHeroQuery(e.target.value);
                  setVisibleCount(30);
                }}
                placeholder="Hero, Modus oder ID..."
                className="w-48 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
              {(['all', 'win', 'loss'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setResultFilter(opt)}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    resultFilter === opt
                      ? 'bg-slate-800 text-slate-100'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt === 'all' ? 'Alle' : opt === 'win' ? 'Siege' : 'Niederlagen'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-300">
              <Filter className="h-3.5 w-3.5 text-slate-400" />
              <select
                value={lobbyFilter}
                onChange={(e) => setLobbyFilter(e.target.value as 'all' | 'ranked' | 'unranked')}
                className="bg-transparent text-xs focus:outline-none"
              >
                <option value="all" className="bg-slate-900">Alle Lobbys</option>
                <option value="ranked" className="bg-slate-900">Nur Ranked</option>
                <option value="unranked" className="bg-slate-900">Unranked / Turbo</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Hero</th>
              <th className="px-3 py-3">Ergebnis</th>
              <th className="px-3 py-3">Modus</th>
              <th className="px-3 py-3">K / D / A</th>
              <th className="px-3 py-3">GPM / XPM</th>
              <th className="px-3 py-3">Dauer</th>
              <th className="px-3 py-3">Gespielt</th>
              <th className="px-4 py-3 text-right">Links</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {displayed.map((m) => {
              const won = didPlayerWin(m);
              const hero = heroMap[m.hero_id];
              const kda = calcKda(m.kills, m.deaths, m.assists);
              return (
                <tr
                  key={m.match_id}
                  onClick={() => onSelectMatch(m)}
                  className="cursor-pointer transition hover:bg-slate-800/40"
                >
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <HeroAvatar hero={hero} heroId={m.hero_id} size="sm" />
                      <div>
                        <div className="font-medium text-slate-100">
                          {hero?.localized_name ?? `Hero #${m.hero_id}`}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {isRadiant(m.player_slot) ? 'Radiant' : 'Dire'}
                          {m.party_size && m.party_size > 1 ? ` · Party (${m.party_size})` : ''}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        won
                          ? 'bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30'
                      }`}
                    >
                      {won ? 'Sieg' : 'Niederlage'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-300">
                    <div>{getGameModeName(m.game_mode)}</div>
                    <div className="text-[11px] text-slate-500">
                      {getLobbyTypeName(m.lobby_type)}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-slate-100">
                      {m.kills} / <span className="text-rose-400">{m.deaths}</span> / {m.assists}
                    </div>
                    <div className="text-[11px] text-slate-400">{kda.toFixed(2)} KDA</div>
                  </td>
                  <td className="px-3 py-2.5 text-slate-300">
                    {typeof m.gold_per_min === 'number' || typeof m.xp_per_min === 'number' ? (
                      <>
                        <span className="text-amber-300">{m.gold_per_min ?? '—'}</span>
                        <span className="text-slate-600"> / </span>
                        <span className="text-sky-300">{m.xp_per_min ?? '—'}</span>
                      </>
                    ) : (
                      <span className="text-slate-500">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 font-mono text-slate-300">
                    {formatDuration(m.duration)}
                  </td>
                  <td className="px-3 py-2.5 text-slate-400">
                    {formatRelativeDate(m.start_time)}
                  </td>
                  <td
                    className="px-4 py-2.5 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-2">
                      <a
                        href={OPENDOTA_MATCH_URL(m.match_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-sky-400"
                        title="Auf OpenDota öffnen"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={DOTABUFF_MATCH_URL(m.match_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-slate-400 hover:text-rose-400"
                        title="Auf Dotabuff öffnen"
                      >
                        DB
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
            {displayed.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  Keine Matches für die aktuellen Filter gefunden.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!compact && visibleCount < filtered.length && (
        <div className="border-t border-slate-800 p-3 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 30)}
            className="rounded-lg border border-slate-700 bg-slate-800/80 px-4 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
          >
            Mehr laden ({filtered.length - visibleCount} verbleibend)
          </button>
        </div>
      )}
    </div>
  );
}
