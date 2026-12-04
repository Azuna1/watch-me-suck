import { ExternalLink, Users } from 'lucide-react';
import { DOTABUFF_PLAYER_URL, OPENDOTA_PLAYER_URL } from '../config';
import { formatRelativeDate } from '../lib/dotaConstants';
import type { PlayerPeer } from '../types/dota';

interface PeersTableProps {
  peers: PlayerPeer[];
}

export function PeersTable({ peers }: PeersTableProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70">
      <div className="flex items-center justify-between border-b border-slate-800 p-4">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Users className="h-4 w-4 text-sky-400" />
            Häufige Mitspieler (Peers)
          </h3>
          <p className="text-xs text-slate-400">
            Winrate gemeinsam im selben Team
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800/80 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="px-4 py-3">Spieler</th>
              <th className="px-3 py-3">Zusammen</th>
              <th className="px-3 py-3">Winrate (Team)</th>
              <th className="px-3 py-3">Zuletzt zusammen</th>
              <th className="px-4 py-3 text-right">Profil</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {peers.map((p) => {
              const wr = p.with_games > 0 ? (p.with_win / p.with_games) * 100 : 0;
              return (
                <tr key={p.account_id} className="hover:bg-slate-800/30">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      {p.avatarfull || p.avatar ? (
                        <img
                          src={p.avatarfull || p.avatar}
                          alt={p.personaname || String(p.account_id)}
                          className="h-7 w-7 rounded-full border border-slate-700 object-cover"
                        />
                      ) : (
                        <div className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-[10px] font-semibold text-slate-300">
                          {(p.personaname || 'P').slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-slate-100">
                          {p.personaname || `Spieler #${p.account_id}`}
                        </div>
                        <div className="text-[11px] text-slate-500">ID {p.account_id}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-medium text-slate-200">
                    {p.with_games} Spiele
                    <span className="ml-1.5 text-slate-500">
                      ({p.with_win}W–{p.with_games - p.with_win}L)
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`font-semibold ${
                        wr >= 50 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {wr.toFixed(1)}%
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-slate-400">
                    {p.last_played ? formatRelativeDate(p.last_played) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <a
                        href={OPENDOTA_PLAYER_URL(p.account_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-slate-400 hover:text-sky-400"
                        title="OpenDota"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <a
                        href={DOTABUFF_PLAYER_URL(p.account_id)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] font-semibold text-slate-400 hover:text-rose-400"
                        title="Dotabuff"
                      >
                        DB
                      </a>
                    </div>
                  </td>
                </tr>
              );
            })}
            {peers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-slate-400">
                  Keine Mitspieler-Daten vorhanden.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
