import { DEFAULT_ROLLING_DAYS, OPENDOTA_API_BASE } from '../config';
import type {
  DashboardBundle,
  DashboardMode,
  HeroInfo,
  ItemInfo,
  MatchDetail,
  ModeDataset,
  PlayerHeroStats,
  PlayerMatch,
  PlayerPeer,
  PlayerResponse,
  WinLoss,
} from '../types/dota';

const MATCH_PROJECTS = [
  'hero_id',
  'start_time',
  'kills',
  'deaths',
  'assists',
  'average_rank',
  'leaver_status',
  'party_size',
  'version',
  'gold_per_min',
  'xp_per_min',
  'hero_damage',
  'tower_damage',
  'hero_healing',
  'last_hits',
  'lane_role',
];

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    throw new Error(`OpenDota API Fehler (${response.status}): ${url}`);
  }
  return (await response.json()) as T;
}

export function normalizeHeroMap(raw: Record<string, HeroInfo>): Record<number, HeroInfo> {
  const map: Record<number, HeroInfo> = {};
  for (const hero of Object.values(raw)) {
    if (hero && typeof hero.id === 'number') {
      map[hero.id] = {
        id: hero.id,
        name: hero.name,
        localized_name: hero.localized_name,
        primary_attr: hero.primary_attr,
        attack_type: hero.attack_type,
        roles: hero.roles ?? [],
        img: hero.img,
        icon: hero.icon,
      };
    }
  }
  return map;
}

export function normalizeItemMap(
  raw: Record<string, { id?: number; dname?: string; img?: string; cost?: number }>
): Record<number, ItemInfo> {
  const map: Record<number, ItemInfo> = {};
  for (const [key, item] of Object.entries(raw)) {
    if (item && typeof item.id === 'number') {
      map[item.id] = {
        id: item.id,
        dname: item.dname || key,
        img: item.img || '',
        cost: item.cost,
      };
    }
  }
  return map;
}

async function fetchModeDataset(
  accountId: number,
  modeFilterQuery: string,
  rollingDays: number,
  projectParams: string
): Promise<ModeDataset> {
  const dateFilter = `${modeFilterQuery}&date=${rollingDays}`;
  const cutoffSec = Math.floor(Date.now() / 1000) - rollingDays * 86400;

  const [wl, matches, heroes, peers] = await Promise.all([
    fetchJson<WinLoss>(`${OPENDOTA_API_BASE}/players/${accountId}/wl?${dateFilter}`),
    fetchJson<PlayerMatch[]>(
      `${OPENDOTA_API_BASE}/players/${accountId}/matches?${dateFilter}&${projectParams}`
    ),
    fetchJson<PlayerHeroStats[]>(
      `${OPENDOTA_API_BASE}/players/${accountId}/heroes?${dateFilter}`
    ),
    fetchJson<PlayerPeer[]>(
      `${OPENDOTA_API_BASE}/players/${accountId}/peers?${dateFilter}`
    ),
  ]);

  const inWindowMatches = matches
    .filter((m) => typeof m.start_time !== 'number' || m.start_time >= cutoffSec)
    .sort((a, b) => (b.start_time ?? 0) - (a.start_time ?? 0));

  return {
    wl,
    matches: inWindowMatches,
    heroes: heroes.filter((h) => h.games > 0).sort((a, b) => b.games - a.games),
    peers: peers.filter((p) => p.with_games >= 2).slice(0, 40),
  };
}

export async function fetchLiveDashboard(
  accountId: number,
  rollingDays = DEFAULT_ROLLING_DAYS
): Promise<DashboardBundle> {
  const projectParams = MATCH_PROJECTS.map((p) => `project=${encodeURIComponent(p)}`).join('&');

  const [player, rawHeroes, rawItems, turbo, ranked] = await Promise.all([
    fetchJson<PlayerResponse>(`${OPENDOTA_API_BASE}/players/${accountId}`),
    fetchJson<Record<string, HeroInfo>>(`${OPENDOTA_API_BASE}/constants/heroes`),
    fetchJson<Record<string, { id?: number; dname?: string; img?: string; cost?: number }>>(
      `${OPENDOTA_API_BASE}/constants/items`
    ),
    fetchModeDataset(accountId, 'significant=0&game_mode=23', rollingDays, projectParams),
    fetchModeDataset(accountId, 'lobby_type=7', rollingDays, projectParams),
  ]);

  return {
    syncedAt: new Date().toISOString(),
    accountId,
    rollingDays,
    source: 'live',
    player,
    modes: { turbo, ranked },
    heroMap: normalizeHeroMap(rawHeroes),
    itemMap: normalizeItemMap(rawItems),
  };
}

export function getModeDataset(bundle: DashboardBundle, mode: DashboardMode): ModeDataset {
  if (bundle.modes?.[mode]) {
    return bundle.modes[mode];
  }
  const fallbackMatches = bundle.matches ?? [];
  const filteredMatches =
    mode === 'turbo'
      ? fallbackMatches.filter((m) => m.game_mode === 23)
      : fallbackMatches.filter((m) => m.lobby_type === 7 || m.lobby_type === 6 || m.lobby_type === 14);
  return {
    wl: bundle.wl ?? { win: 0, lose: 0 },
    matches: filteredMatches,
    heroes: bundle.heroes ?? [],
    peers: bundle.peers ?? [],
  };
}

export async function fetchSyncedDashboard(): Promise<DashboardBundle | null> {
  try {
    const res = await fetch(`./data/dashboard.json?t=${Math.floor(Date.now() / 60000)}`);
    if (!res.ok) return null;
    const data = (await res.json()) as DashboardBundle;
    if (!data || (!data.modes && !Array.isArray(data.matches))) return null;
    return { ...data, source: 'synced' };
  } catch {
    return null;
  }
}

export async function fetchMatchDetail(matchId: number): Promise<MatchDetail> {
  return fetchJson<MatchDetail>(`${OPENDOTA_API_BASE}/matches/${matchId}`);
}

export async function requestMatchParse(matchId: number): Promise<{ job?: { jobId: number } }> {
  return fetchJson<{ job?: { jobId: number } }>(`${OPENDOTA_API_BASE}/request/${matchId}`, {
    method: 'POST',
  });
}
