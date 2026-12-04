import { describe, expect, it } from 'vitest';
import {
  calcKda,
  computeDurationBuckets,
  computeHeroTrend,
  computeOverviewStats,
  computePartyBuckets,
  computeRollingTrend,
  computeWeekdayBuckets,
  didPlayerWin,
} from './analytics';
import { formatDuration, formatRankTier } from './dotaConstants';
import { normalizeHeroMap, normalizeItemMap } from './opendota';
import type { PlayerMatch } from '../types/dota';

function makeMatch(overrides: Partial<PlayerMatch> = {}): PlayerMatch {
  return {
    match_id: 1,
    player_slot: 0,
    radiant_win: true,
    duration: 2100,
    game_mode: 22,
    lobby_type: 7,
    hero_id: 1,
    start_time: 1700000000,
    kills: 8,
    deaths: 4,
    assists: 12,
    gold_per_min: 550,
    xp_per_min: 620,
    ...overrides,
  };
}

describe('analytics', () => {
  it('detects win/loss for Radiant and Dire slots', () => {
    expect(didPlayerWin({ player_slot: 0, radiant_win: true })).toBe(true);
    expect(didPlayerWin({ player_slot: 4, radiant_win: false })).toBe(false);
    expect(didPlayerWin({ player_slot: 128, radiant_win: false })).toBe(true);
    expect(didPlayerWin({ player_slot: 132, radiant_win: true })).toBe(false);
  });

  it('computes KDA without division by zero', () => {
    expect(calcKda(10, 0, 5)).toBe(15);
    expect(calcKda(6, 3, 9)).toBe(5);
  });

  it('computes overview stats, streaks, and side splits', () => {
    // Newest -> oldest: W, W, L, W
    const matches: PlayerMatch[] = [
      makeMatch({ match_id: 4, player_slot: 0, radiant_win: true, kills: 10, deaths: 2, assists: 10 }),
      makeMatch({ match_id: 3, player_slot: 128, radiant_win: false, kills: 6, deaths: 4, assists: 8 }),
      makeMatch({ match_id: 2, player_slot: 1, radiant_win: false, kills: 2, deaths: 8, assists: 4 }),
      makeMatch({ match_id: 1, player_slot: 129, radiant_win: false, kills: 8, deaths: 2, assists: 6 }),
    ];

    const stats = computeOverviewStats(matches);
    expect(stats.totalGames).toBe(4);
    expect(stats.wins).toBe(3);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBe(75);
    expect(stats.currentStreak).toEqual({ type: 'win', count: 2 });
    expect(stats.bestWinStreak).toBe(2);
    expect(stats.radiant).toEqual({ games: 2, wins: 1, winRate: 50 });
    expect(stats.dire).toEqual({ games: 2, wins: 2, winRate: 100 });
    expect(stats.avgGpm).toBe(550);
  });

  it('computes rolling trend and duration/weekday buckets', () => {
    const matches = [
      makeMatch({ match_id: 3, duration: 1200, radiant_win: true, start_time: 1700000000 }),
      makeMatch({ match_id: 2, duration: 2400, radiant_win: false, start_time: 1700000000 - 86400 }),
      makeMatch({ match_id: 1, duration: 3600, radiant_win: true, start_time: 1700000000 - 172800 }),
    ];

    const trend = computeRollingTrend(matches, 2);
    expect(trend).toHaveLength(3);
    expect(trend[0].matchId).toBe(1);
    expect(trend[0].rollingWinRate).toBe(100);
    expect(trend[1].rollingWinRate).toBe(50);
    expect(trend[2].rollingWinRate).toBe(50);

    const durBuckets = computeDurationBuckets(matches, 'ranked');
    expect(durBuckets[0].games).toBe(1); // < 25 min
    expect(durBuckets[2].games).toBe(1); // 35-45 min
    expect(durBuckets[4].games).toBe(1); // > 55 min

    const turboBuckets = computeDurationBuckets(
      [
        makeMatch({ match_id: 10, duration: 800 }), // < 15 min
        makeMatch({ match_id: 11, duration: 1100 }), // 15-20 min
        makeMatch({ match_id: 12, duration: 1900 }), // > 30 min
      ],
      'turbo'
    );
    expect(turboBuckets[0].label).toBe('< 15 Min.');
    expect(turboBuckets[0].games).toBe(1);
    expect(turboBuckets[1].games).toBe(1);
    expect(turboBuckets[4].games).toBe(1);

    const weekdayBuckets = computeWeekdayBuckets(matches);
    expect(weekdayBuckets.reduce((s, b) => s + b.games, 0)).toBe(3);
  });

  it('handles matches with missing optional/projected fields without throwing', () => {
    const sparseMatch = {
      match_id: 99,
      player_slot: 0,
      radiant_win: true,
      duration: 1800,
      game_mode: 22,
      lobby_type: 0,
    } as unknown as PlayerMatch;

    const stats = computeOverviewStats([sparseMatch]);
    expect(stats.totalGames).toBe(1);
    expect(stats.avgKills).toBe(0);
    expect(computeWeekdayBuckets([sparseMatch]).reduce((s, b) => s + b.games, 0)).toBe(0);
    expect(computeRollingTrend([sparseMatch])[0].dateLabel).toBe('#1');
  });

  it('computes hero learning curve trends and preserves order when timestamps are stripped', () => {
    // Newest -> oldest: Invoker (74) won last 2 games (high KDA/GPM), lost first 2 games (low KDA/GPM)
    const matches: PlayerMatch[] = [
      makeMatch({ match_id: 104, hero_id: 74, radiant_win: true, kills: 14, deaths: 2, assists: 10, gold_per_min: 800, start_time: undefined }),
      makeMatch({ match_id: 103, hero_id: 74, radiant_win: true, kills: 12, deaths: 2, assists: 8, gold_per_min: 760, start_time: undefined }),
      makeMatch({ match_id: 102, hero_id: 1, radiant_win: true, start_time: undefined }),
      makeMatch({ match_id: 101, hero_id: 74, radiant_win: false, kills: 3, deaths: 8, assists: 5, gold_per_min: 500, start_time: undefined }),
      makeMatch({ match_id: 100, hero_id: 74, radiant_win: false, kills: 2, deaths: 8, assists: 6, gold_per_min: 460, start_time: undefined }),
    ];

    const invoker = computeHeroTrend(matches, 74);
    expect(invoker.totalGames).toBe(4);
    expect(invoker.winRate).toBe(50);
    expect(invoker.points.map((p) => p.matchId)).toEqual([100, 101, 103, 104]);
    expect(invoker.points[0].cumulativeWinRate).toBe(0);
    expect(invoker.points[3].cumulativeWinRate).toBe(50);
    expect(invoker.earlyVsRecent).not.toBeNull();
    expect(invoker.earlyVsRecent?.earlyWinRate).toBe(0);
    expect(invoker.earlyVsRecent?.recentWinRate).toBe(100);
    expect(invoker.earlyVsRecent?.winRateDelta).toBe(100);
    expect(invoker.earlyVsRecent?.gpmDelta).toBe(300);
  });

  it('computes solo vs party winrate buckets', () => {
    const matches: PlayerMatch[] = [
      makeMatch({ match_id: 1, party_size: 1, radiant_win: true }),
      makeMatch({ match_id: 2, party_size: 2, radiant_win: false }),
      makeMatch({ match_id: 3, party_size: 4, radiant_win: true }),
    ];
    const buckets = computePartyBuckets(matches);
    expect(buckets[0]).toEqual({ label: 'Solo', games: 1, wins: 1, winRate: 100 });
    expect(buckets[1]).toEqual({ label: '2er Party', games: 1, wins: 0, winRate: 0 });
    expect(buckets[2]).toEqual({ label: '3er+ Party', games: 1, wins: 1, winRate: 100 });
  });
});

describe('dotaConstants & normalizers', () => {
  it('formats rank tiers and durations', () => {
    expect(formatRankTier(43)).toBe('Archon 3');
    expect(formatRankTier(80, 120)).toBe('Immortal #120');
    expect(formatRankTier(null)).toBe('Unranked');
    expect(formatDuration(2105)).toBe('35:05');
  });

  it('normalizes OpenDota hero and item constant maps', () => {
    const heroMap = normalizeHeroMap({
      '1': {
        id: 1,
        name: 'npc_dota_hero_antimage',
        localized_name: 'Anti-Mage',
        primary_attr: 'agi',
        attack_type: 'Melee',
        roles: ['Carry'],
        img: '/img.png',
        icon: '/icon.png',
      },
    });
    expect(heroMap[1].localized_name).toBe('Anti-Mage');

    const itemMap = normalizeItemMap({
      blink: { id: 1, dname: 'Blink Dagger', img: '/blink.png', cost: 2250 },
    });
    expect(itemMap[1].dname).toBe('Blink Dagger');
  });
});
