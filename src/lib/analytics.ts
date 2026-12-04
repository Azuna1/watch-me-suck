import type { DashboardMode, PlayerMatch } from '../types/dota';

export function isRadiant(playerSlot: number): boolean {
  return playerSlot < 128;
}

export function didPlayerWin(match: Pick<PlayerMatch, 'player_slot' | 'radiant_win'>): boolean {
  return isRadiant(match.player_slot) === match.radiant_win;
}

export function calcKda(kills: number, deaths: number, assists: number): number {
  return (kills + assists) / Math.max(1, deaths);
}

export interface OverviewStats {
  totalGames: number;
  wins: number;
  losses: number;
  winRate: number;
  recent20WinRate: number;
  recent20Wins: number;
  recent20Games: number;
  avgKills: number;
  avgDeaths: number;
  avgAssists: number;
  avgKda: number;
  avgDuration: number;
  avgGpm: number | null;
  avgXpm: number | null;
  avgHeroDamage: number | null;
  avgLastHits: number | null;
  currentStreak: { type: 'win' | 'loss'; count: number };
  bestWinStreak: number;
  radiant: { games: number; wins: number; winRate: number };
  dire: { games: number; wins: number; winRate: number };
}

export interface RollingTrendPoint {
  index: number;
  matchId: number;
  dateLabel: string;
  win: number;
  rollingWinRate: number;
  kda: number;
  gpm: number | null;
  xpm: number | null;
}

export interface BucketStat {
  label: string;
  games: number;
  wins: number;
  winRate: number;
}

function averageDefined(values: Array<number | null | undefined>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((sum, v) => sum + v, 0) / valid.length;
}

export function computeOverviewStats(matches: PlayerMatch[]): OverviewStats {
  const totalGames = matches.length;
  if (totalGames === 0) {
    return {
      totalGames: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      recent20WinRate: 0,
      recent20Wins: 0,
      recent20Games: 0,
      avgKills: 0,
      avgDeaths: 0,
      avgAssists: 0,
      avgKda: 0,
      avgDuration: 0,
      avgGpm: null,
      avgXpm: null,
      avgHeroDamage: null,
      avgLastHits: null,
      currentStreak: { type: 'win', count: 0 },
      bestWinStreak: 0,
      radiant: { games: 0, wins: 0, winRate: 0 },
      dire: { games: 0, wins: 0, winRate: 0 },
    };
  }

  let wins = 0;
  let totalKills = 0;
  let totalDeaths = 0;
  let totalAssists = 0;
  let totalDuration = 0;
  let radiantGames = 0;
  let radiantWins = 0;
  let direGames = 0;
  let direWins = 0;

  for (const m of matches) {
    const won = didPlayerWin(m);
    if (won) wins++;
    totalKills += Number.isFinite(m.kills) ? m.kills : 0;
    totalDeaths += Number.isFinite(m.deaths) ? m.deaths : 0;
    totalAssists += Number.isFinite(m.assists) ? m.assists : 0;
    totalDuration += Number.isFinite(m.duration) ? m.duration : 0;

    if (isRadiant(m.player_slot)) {
      radiantGames++;
      if (won) radiantWins++;
    } else {
      direGames++;
      if (won) direWins++;
    }
  }

  const recent20 = matches.slice(0, 20);
  const recent20Wins = recent20.filter(didPlayerWin).length;

  const firstWon = didPlayerWin(matches[0]);
  let currentStreakCount = 0;
  for (const m of matches) {
    if (didPlayerWin(m) === firstWon) {
      currentStreakCount++;
    } else {
      break;
    }
  }

  let bestWinStreak = 0;
  let runningWinStreak = 0;
  for (let i = matches.length - 1; i >= 0; i--) {
    if (didPlayerWin(matches[i])) {
      runningWinStreak++;
      if (runningWinStreak > bestWinStreak) bestWinStreak = runningWinStreak;
    } else {
      runningWinStreak = 0;
    }
  }

  return {
    totalGames,
    wins,
    losses: totalGames - wins,
    winRate: (wins / totalGames) * 100,
    recent20WinRate: recent20.length > 0 ? (recent20Wins / recent20.length) * 100 : 0,
    recent20Wins,
    recent20Games: recent20.length,
    avgKills: totalKills / totalGames,
    avgDeaths: totalDeaths / totalGames,
    avgAssists: totalAssists / totalGames,
    avgKda: calcKda(totalKills, totalDeaths, totalAssists),
    avgDuration: totalDuration / totalGames,
    avgGpm: averageDefined(matches.map((m) => m.gold_per_min)),
    avgXpm: averageDefined(matches.map((m) => m.xp_per_min)),
    avgHeroDamage: averageDefined(matches.map((m) => m.hero_damage)),
    avgLastHits: averageDefined(matches.map((m) => m.last_hits)),
    currentStreak: { type: firstWon ? 'win' : 'loss', count: currentStreakCount },
    bestWinStreak,
    radiant: {
      games: radiantGames,
      wins: radiantWins,
      winRate: radiantGames > 0 ? (radiantWins / radiantGames) * 100 : 0,
    },
    dire: {
      games: direGames,
      wins: direWins,
      winRate: direGames > 0 ? (direWins / direGames) * 100 : 0,
    },
  };
}

export function computeRollingTrend(matches: PlayerMatch[], windowSize = 10, maxPoints = 60): RollingTrendPoint[] {
  const chronological = [...matches].slice(0, maxPoints).reverse();
  return chronological.map((m, idx) => {
    const start = Math.max(0, idx - windowSize + 1);
    const slice = chronological.slice(start, idx + 1);
    const sliceWins = slice.filter(didPlayerWin).length;
    const dateLabel =
      typeof m.start_time === 'number' && Number.isFinite(m.start_time)
        ? new Date(m.start_time * 1000).toLocaleDateString('de-DE', {
            day: '2-digit',
            month: '2-digit',
          })
        : `#${idx + 1}`;

    return {
      index: idx + 1,
      matchId: m.match_id,
      dateLabel,
      win: didPlayerWin(m) ? 1 : 0,
      rollingWinRate: Math.round((sliceWins / slice.length) * 1000) / 10,
      kda: Math.round(calcKda(m.kills ?? 0, m.deaths ?? 0, m.assists ?? 0) * 100) / 100,
      gpm: typeof m.gold_per_min === 'number' ? m.gold_per_min : null,
      xpm: typeof m.xp_per_min === 'number' ? m.xp_per_min : null,
    };
  });
}

export function computeDurationBuckets(
  matches: PlayerMatch[],
  mode: DashboardMode = 'ranked'
): BucketStat[] {
  const buckets =
    mode === 'turbo'
      ? [
          { label: '< 15 Min.', min: 0, max: 15 * 60, games: 0, wins: 0 },
          { label: '15–20 Min.', min: 15 * 60, max: 20 * 60, games: 0, wins: 0 },
          { label: '20–25 Min.', min: 20 * 60, max: 25 * 60, games: 0, wins: 0 },
          { label: '25–30 Min.', min: 25 * 60, max: 30 * 60, games: 0, wins: 0 },
          { label: '> 30 Min.', min: 30 * 60, max: Infinity, games: 0, wins: 0 },
        ]
      : [
          { label: '< 25 Min.', min: 0, max: 25 * 60, games: 0, wins: 0 },
          { label: '25–35 Min.', min: 25 * 60, max: 35 * 60, games: 0, wins: 0 },
          { label: '35–45 Min.', min: 35 * 60, max: 45 * 60, games: 0, wins: 0 },
          { label: '45–55 Min.', min: 45 * 60, max: 55 * 60, games: 0, wins: 0 },
          { label: '> 55 Min.', min: 55 * 60, max: Infinity, games: 0, wins: 0 },
        ];

  for (const m of matches) {
    const bucket = buckets.find((b) => m.duration >= b.min && m.duration < b.max);
    if (bucket) {
      bucket.games++;
      if (didPlayerWin(m)) bucket.wins++;
    }
  }

  return buckets.map((b) => ({
    label: b.label,
    games: b.games,
    wins: b.wins,
    winRate: b.games > 0 ? Math.round((b.wins / b.games) * 1000) / 10 : 0,
  }));
}

export function computeWeekdayBuckets(matches: PlayerMatch[]): BucketStat[] {
  const labels = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const buckets = labels.map((label) => ({ label, games: 0, wins: 0 }));

  for (const m of matches) {
    if (typeof m.start_time !== 'number' || !Number.isFinite(m.start_time)) continue;
    const jsDay = new Date(m.start_time * 1000).getDay();
    const idx = jsDay === 0 ? 6 : jsDay - 1;
    if (!buckets[idx]) continue;
    buckets[idx].games++;
    if (didPlayerWin(m)) buckets[idx].wins++;
  }

  return buckets.map((b) => ({
    label: b.label,
    games: b.games,
    wins: b.wins,
    winRate: b.games > 0 ? Math.round((b.wins / b.games) * 1000) / 10 : 0,
  }));
}
