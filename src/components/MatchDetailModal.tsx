import { useEffect, useState } from 'react';
import { ExternalLink, Loader2, RefreshCw, X } from 'lucide-react';
import { DOTABUFF_MATCH_URL, OPENDOTA_MATCH_URL } from '../config';
import { didPlayerWin, isRadiant } from '../lib/analytics';
import {
  formatDuration,
  getGameModeName,
  getHeroImageUrl,
  getLobbyTypeName,
} from '../lib/dotaConstants';
import { fetchMatchDetail, requestMatchParse } from '../lib/opendota';
import type { HeroInfo, ItemInfo, MatchDetail, PlayerMatch } from '../types/dota';
import { HeroAvatar } from './HeroAvatar';

interface MatchDetailModalProps {
  match: PlayerMatch;
  accountId: number;
  heroMap: Record<number, HeroInfo>;
  itemMap: Record<number, ItemInfo>;
  onClose: () => void;
}

export function MatchDetailModal({
  match,
  accountId,
  heroMap,
  itemMap,
  onClose,
}: MatchDetailModalProps) {
  const [detail, setDetail] = useState<MatchDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [parseStatus, setParseStatus] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setParseStatus(null);

    fetchMatchDetail(match.match_id)
      .then((res) => {
        if (!cancelled) {
          setDetail(res);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Live-Matchdetails konnten nicht von OpenDota geladen werden.'
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [match.match_id]);

  const handleRequestParse = async () => {
    setParseStatus('Fordere Replay-Parse bei OpenDota an...');
    try {
      const res = await requestMatchParse(match.match_id);
      setParseStatus(
        res.job?.jobId
          ? `Parse-Job #${res.job.jobId} gestartet. Details sind in ~1–2 Min. verfügbar.`
          : 'Parse-Anfrage gesendet.'
      );
    } catch {
      setParseStatus('Parse-Anfrage fehlgeschlagen (evtl. Replay abgelaufen oder Rate-Limit).');
    }
  };

  const won = didPlayerWin(match);
  const radiantPlayers = detail?.players.filter((p) => isRadiant(p.player_slot)) ?? [];
  const direPlayers = detail?.players.filter((p) => !isRadiant(p.player_slot)) ?? [];

  const renderTeam = (title: string, players: MatchDetail['players'], isRadTeam: boolean) => (
    <div className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-950/60">
      <div
        className={`flex items-center justify-between border-b border-slate-800 px-3 py-2 text-xs font-semibold ${
          isRadTeam ? 'text-emerald-400' : 'text-rose-400'
        }`}
      >
        <span>
          {title} {detail?.radiant_win === isRadTeam ? '· Gewinner' : ''}
        </span>
        {detail && (
          <span className="font-mono text-slate-300">
            Kills: {isRadTeam ? (detail.radiant_score ?? '—') : (detail.dire_score ?? '—')}
          </span>
        )}
      </div>
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b border-slate-800/80 text-[10px] uppercase text-slate-500">
            <th className="px-3 py-2">Hero / Spieler</th>
            <th className="px-2 py-2">K/D/A</th>
            <th className="px-2 py-2">LH/DN</th>
            <th className="px-2 py-2">GPM/XPM</th>
            <th className="px-2 py-2">Schaden</th>
            <th className="px-3 py-2">Items</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/50">
          {players.map((p) => {
            const isMe = p.account_id === accountId || p.player_slot === match.player_slot;
            const itemIds = [p.item_0, p.item_1, p.item_2, p.item_3, p.item_4, p.item_5].filter(
              (id): id is number => typeof id === 'number' && id > 0
            );
            return (
              <tr key={p.player_slot} className={isMe ? 'bg-rose-500/10' : ''}>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <HeroAvatar hero={heroMap[p.hero_id]} heroId={p.hero_id} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate font-medium text-slate-100">
                        {p.personaname || 'Anonym'}
                        {isMe && (
                          <span className="ml-1.5 rounded bg-rose-500/20 px-1 py-0.5 text-[10px] text-rose-300">
                            Du
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {heroMap[p.hero_id]?.localized_name ?? `Hero #${p.hero_id}`} · Lvl {p.level}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-2 font-medium text-slate-200">
                  {p.kills}/{p.deaths}/{p.assists}
                </td>
                <td className="px-2 py-2 text-slate-400">
                  {p.last_hits}/{p.denies}
                </td>
                <td className="px-2 py-2">
                  <span className="text-amber-300">{p.gold_per_min}</span>
                  <span className="text-slate-600">/</span>
                  <span className="text-sky-300">{p.xp_per_min}</span>
                </td>
                <td className="px-2 py-2 text-slate-300">
                  {p.hero_damage ? `${(p.hero_damage / 1000).toFixed(1)}k` : '—'}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-wrap gap-1">
                    {itemIds.map((id, idx) => {
                      const item = itemMap[id];
                      const imgUrl = item?.img ? getHeroImageUrl(item.img) : '';
                      return imgUrl ? (
                        <img
                          key={`${id}-${idx}`}
                          src={imgUrl}
                          alt={item.dname}
                          title={item.dname}
                          className="h-5 w-7 rounded border border-slate-700 object-cover"
                        />
                      ) : (
                        <span
                          key={`${id}-${idx}`}
                          className="rounded bg-slate-800 px-1 py-0.5 text-[10px] text-slate-400"
                        >
                          #{id}
                        </span>
                      );
                    })}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900/95 px-5 py-4 backdrop-blur">
          <div>
            <div className="flex items-center gap-2">
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  won ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                }`}
              >
                {won ? 'Sieg' : 'Niederlage'}
              </span>
              <h2 className="text-base font-bold text-slate-100">
                Match #{match.match_id}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              {getGameModeName(match.game_mode)} · {getLobbyTypeName(match.lobby_type)} · Dauer{' '}
              {formatDuration(match.duration)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={OPENDOTA_MATCH_URL(match.match_id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              OpenDota <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={DOTABUFF_MATCH_URL(match.match_id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Dotabuff <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={handleRequestParse}
              className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1.5 text-xs font-medium text-sky-300 hover:bg-sky-500/20"
            >
              <RefreshCw className="h-3 w-3" /> Replay parsen
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              aria-label="Schließen"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5">
          {parseStatus && (
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
              {parseStatus}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              Lade 5v5 Match-Details von OpenDota...
            </div>
          ) : error ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
              <p className="font-semibold">Live-Details nicht verfügbar</p>
              <p className="mt-1 text-amber-200/80">{error}</p>
              <p className="mt-2 text-slate-300">
                Dein Score in diesem Spiel: {match.kills}/{match.deaths}/{match.assists}
                {typeof match.gold_per_min === 'number'
                  ? ` · ${match.gold_per_min} GPM / ${match.xp_per_min ?? '—'} XPM`
                  : ''}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {renderTeam('Radiant', radiantPlayers, true)}
              {renderTeam('Dire', direPlayers, false)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
