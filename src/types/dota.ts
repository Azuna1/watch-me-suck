export interface PlayerProfile {
  account_id: number;
  personaname?: string;
  name?: string | null;
  avatar?: string;
  avatarmedium?: string;
  avatarfull?: string;
  profileurl?: string;
  steamid?: string;
  loccountrycode?: string | null;
}

export interface PlayerResponse {
  profile?: PlayerProfile;
  rank_tier?: number | null;
  leaderboard_rank?: number | null;
  computed_mmr?: number | null;
  computed_mmr_turbo?: number | null;
}

export type DashboardMode = 'turbo' | 'ranked';

export interface ModeDataset {
  wl: WinLoss;
  matches: PlayerMatch[];
  heroes: PlayerHeroStats[];
  peers: PlayerPeer[];
}

export interface WinLoss {
  win: number;
  lose: number;
}

export interface PlayerMatch {
  match_id: number;
  player_slot: number;
  radiant_win: boolean;
  duration: number;
  game_mode: number;
  lobby_type: number;
  hero_id: number;
  start_time?: number;
  version?: number | null;
  kills: number;
  deaths: number;
  assists: number;
  average_rank?: number | null;
  leaver_status?: number;
  party_size?: number | null;
  gold_per_min?: number | null;
  xp_per_min?: number | null;
  hero_damage?: number | null;
  tower_damage?: number | null;
  hero_healing?: number | null;
  last_hits?: number | null;
  lane_role?: number | null;
}

export interface PlayerHeroStats {
  hero_id: number;
  last_played?: number;
  games: number;
  win: number;
  with_games: number;
  with_win: number;
  against_games: number;
  against_win: number;
}

export interface PlayerPeer {
  account_id: number;
  last_played?: number;
  win: number;
  games: number;
  with_win: number;
  with_games: number;
  against_win: number;
  against_games: number;
  personaname?: string;
  avatar?: string;
  avatarfull?: string;
}

export interface PlayerTotal {
  field: string;
  n: number;
  sum: number;
}

export interface HeroInfo {
  id: number;
  name: string;
  localized_name: string;
  primary_attr: string;
  attack_type: string;
  roles: string[];
  img: string;
  icon: string;
}

export interface ItemInfo {
  id: number;
  dname: string;
  img: string;
  cost?: number;
}

export interface MatchPlayerDetail {
  account_id?: number | null;
  personaname?: string;
  player_slot: number;
  hero_id: number;
  kills: number;
  deaths: number;
  assists: number;
  last_hits: number;
  denies: number;
  gold_per_min: number;
  xp_per_min: number;
  level: number;
  net_worth?: number;
  hero_damage?: number;
  tower_damage?: number;
  hero_healing?: number;
  item_0?: number;
  item_1?: number;
  item_2?: number;
  item_3?: number;
  item_4?: number;
  item_5?: number;
  item_neutral?: number;
}

export interface MatchDetail {
  match_id: number;
  duration: number;
  start_time: number;
  radiant_win: boolean;
  radiant_score?: number;
  dire_score?: number;
  game_mode: number;
  lobby_type: number;
  version?: number | null;
  players: MatchPlayerDetail[];
}

export interface DashboardBundle {
  syncedAt: string;
  accountId: number;
  rollingDays?: number;
  source: 'synced' | 'live' | 'demo';
  player: PlayerResponse;
  modes: Record<DashboardMode, ModeDataset>;
  // Legacy top-level fields kept optional for backwards compatibility with older dashboard.json
  wl?: WinLoss;
  matches?: PlayerMatch[];
  heroes?: PlayerHeroStats[];
  peers?: PlayerPeer[];
  totals?: PlayerTotal[];
  heroMap: Record<number, HeroInfo>;
  itemMap: Record<number, ItemInfo>;
}
