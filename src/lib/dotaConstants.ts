import { STEAM_CDN_BASE } from '../config';

export const GAME_MODES: Record<number, string> = {
  0: 'Unbekannt',
  1: 'All Pick',
  2: 'Captains Mode',
  3: 'Random Draft',
  4: 'Single Draft',
  5: 'All Random',
  11: 'Mid Only',
  12: 'Least Played',
  15: 'Custom',
  16: 'Captains Draft',
  18: 'Ability Draft',
  20: 'All Random Deathmatch',
  22: 'All Draft',
  23: 'Turbo',
};

export const LOBBY_TYPES: Record<number, string> = {
  0: 'Normal',
  1: 'Practice',
  2: 'Tournament',
  5: 'Ranked Team',
  6: 'Ranked Solo',
  7: 'Ranked',
  8: '1v1 Mid',
  9: 'Battle Cup',
  12: 'Event',
  14: 'Ranked (Immortal)',
};

export const LANE_ROLES: Record<number, string> = {
  1: 'Safe Lane',
  2: 'Mid Lane',
  3: 'Off Lane',
  4: 'Jungle',
};

const RANK_TIERS: Record<number, string> = {
  1: 'Herald',
  2: 'Guardian',
  3: 'Crusader',
  4: 'Archon',
  5: 'Legend',
  6: 'Ancient',
  7: 'Divine',
  8: 'Immortal',
};

export function formatRankTier(rankTier?: number | null, leaderboardRank?: number | null): string {
  if (!rankTier) return 'Unranked';
  const tier = Math.floor(rankTier / 10);
  const stars = rankTier % 10;
  const name = RANK_TIERS[tier];
  if (!name) return 'Unranked';
  if (tier === 8) {
    return leaderboardRank ? `Immortal #${leaderboardRank}` : 'Immortal';
  }
  return stars > 0 ? `${name} ${stars}` : name;
}

export function getGameModeName(modeId: number): string {
  return GAME_MODES[modeId] ?? `Mode #${modeId}`;
}

export function getLobbyTypeName(lobbyId: number): string {
  return LOBBY_TYPES[lobbyId] ?? `Lobby #${lobbyId}`;
}

export function getHeroImageUrl(imgPath?: string): string {
  if (!imgPath) return '';
  if (imgPath.startsWith('http')) return imgPath;
  return `${STEAM_CDN_BASE}${imgPath}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '—';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatRelativeDate(unixSeconds: number): string {
  if (!Number.isFinite(unixSeconds) || unixSeconds <= 0) return '—';
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - unixSeconds);
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60));
    return `vor ${mins} Min.`;
  }
  if (diffSec < 86400) {
    const hrs = Math.floor(diffSec / 3600);
    return `vor ${hrs} Std.`;
  }
  if (diffSec < 86400 * 30) {
    const days = Math.floor(diffSec / 86400);
    return `vor ${days} ${days === 1 ? 'Tag' : 'Tagen'}`;
  }
  return new Date(unixSeconds * 1000).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}
