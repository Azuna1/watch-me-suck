import { DEFAULT_ACCOUNT_ID } from '../config';
import type { DashboardBundle, HeroInfo, ModeDataset, PlayerHeroStats, PlayerMatch } from '../types/dota';

const DEMO_HEROES: HeroInfo[] = [
  { id: 1, name: 'npc_dota_hero_antimage', localized_name: 'Anti-Mage', primary_attr: 'agi', attack_type: 'Melee', roles: ['Carry', 'Escape'], img: '/apps/dota2/images/dota_react/heroes/antimage.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/antimage.png?' },
  { id: 2, name: 'npc_dota_hero_axe', localized_name: 'Axe', primary_attr: 'str', attack_type: 'Melee', roles: ['Initiator', 'Durable'], img: '/apps/dota2/images/dota_react/heroes/axe.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/axe.png?' },
  { id: 5, name: 'npc_dota_hero_crystal_maiden', localized_name: 'Crystal Maiden', primary_attr: 'int', attack_type: 'Ranged', roles: ['Support', 'Disabler'], img: '/apps/dota2/images/dota_react/heroes/crystal_maiden.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/crystal_maiden.png?' },
  { id: 8, name: 'npc_dota_hero_juggernaut', localized_name: 'Juggernaut', primary_attr: 'agi', attack_type: 'Melee', roles: ['Carry', 'Pusher'], img: '/apps/dota2/images/dota_react/heroes/juggernaut.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/juggernaut.png?' },
  { id: 11, name: 'npc_dota_hero_nevermore', localized_name: 'Shadow Fiend', primary_attr: 'agi', attack_type: 'Ranged', roles: ['Carry', 'Nuker'], img: '/apps/dota2/images/dota_react/heroes/nevermore.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/nevermore.png?' },
  { id: 14, name: 'npc_dota_hero_pudge', localized_name: 'Pudge', primary_attr: 'str', attack_type: 'Melee', roles: ['Disabler', 'Initiator'], img: '/apps/dota2/images/dota_react/heroes/pudge.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/pudge.png?' },
  { id: 26, name: 'npc_dota_hero_lion', localized_name: 'Lion', primary_attr: 'int', attack_type: 'Ranged', roles: ['Support', 'Disabler'], img: '/apps/dota2/images/dota_react/heroes/lion.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/lion.png?' },
  { id: 44, name: 'npc_dota_hero_phantom_assassin', localized_name: 'Phantom Assassin', primary_attr: 'agi', attack_type: 'Melee', roles: ['Carry', 'Escape'], img: '/apps/dota2/images/dota_react/heroes/phantom_assassin.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/phantom_assassin.png?' },
  { id: 74, name: 'npc_dota_hero_invoker', localized_name: 'Invoker', primary_attr: 'all', attack_type: 'Ranged', roles: ['Carry', 'Nuker'], img: '/apps/dota2/images/dota_react/heroes/invoker.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/invoker.png?' },
  { id: 86, name: 'npc_dota_hero_rubick', localized_name: 'Rubick', primary_attr: 'int', attack_type: 'Ranged', roles: ['Support', 'Disabler'], img: '/apps/dota2/images/dota_react/heroes/rubick.png?', icon: '/apps/dota2/images/dota_react/heroes/icons/rubick.png?' },
];

function buildDemoModeDataset(
  nowSec: number,
  heroIds: number[],
  mode: 'turbo' | 'ranked'
): ModeDataset {
  const isTurbo = mode === 'turbo';
  const matches: PlayerMatch[] = Array.from({ length: 40 }, (_, i) => {
    const heroId = heroIds[(i * (isTurbo ? 3 : 2) + (i % 5)) % heroIds.length];
    const isRad = i % 2 === 0;
    const win = (i * 7 + (isTurbo ? 3 : 1)) % 10 < 5 || i < (isTurbo ? 3 : 1);
    const radiantWin = isRad ? win : !win;
    const kills = (isTurbo ? 5 : 3) + ((i * 5) % 14);
    const deaths = 2 + ((i * 3) % 9);
    const assists = (isTurbo ? 7 : 5) + ((i * 7) % 16);
    return {
      match_id: (isTurbo ? 8290000000 : 8050000000) - i * 1371,
      player_slot: isRad ? i % 5 : 128 + (i % 5),
      radiant_win: radiantWin,
      duration: isTurbo ? 900 + ((i * 157) % 1100) : 1500 + ((i * 293) % 2100),
      game_mode: isTurbo ? 23 : 22,
      lobby_type: isTurbo ? 0 : 7,
      hero_id: heroId,
      start_time: nowSec - (i + 1) * 28800,
      kills,
      deaths,
      assists,
      gold_per_min: (isTurbo ? 680 : 390) + ((i * 47) % 290),
      xp_per_min: (isTurbo ? 760 : 460) + ((i * 53) % 310),
      hero_damage: 14000 + ((i * 1987) % 28000),
      tower_damage: 800 + ((i * 613) % 6200),
      last_hits: 90 + ((i * 29) % 260),
      party_size: i % 3 === 0 ? 2 : 1,
    };
  });

  const heroStatsMap = new Map<number, PlayerHeroStats>();
  for (const m of matches) {
    const won = (m.player_slot < 128) === m.radiant_win;
    const prev = heroStatsMap.get(m.hero_id) ?? {
      hero_id: m.hero_id,
      last_played: m.start_time,
      games: 0,
      win: 0,
      with_games: 0,
      with_win: 0,
      against_games: 0,
      against_win: 0,
    };
    prev.games += 1;
    if (won) prev.win += 1;
    prev.last_played = Math.max(prev.last_played, m.start_time);
    heroStatsMap.set(m.hero_id, prev);
  }

  const wins = matches.filter((m) => (m.player_slot < 128) === m.radiant_win).length;
  return {
    wl: { win: wins, lose: matches.length - wins },
    matches,
    heroes: [...heroStatsMap.values()].sort((a, b) => b.games - a.games),
    peers: [
      { account_id: 100001, personaname: 'Demo Mate 1', games: 18, win: 11, with_games: 18, with_win: 11, against_games: 0, against_win: 0, last_played: nowSec - 86400 },
      { account_id: 100002, personaname: 'Demo Mate 2', games: 12, win: 5, with_games: 12, with_win: 5, against_games: 1, against_win: 1, last_played: nowSec - 172800 },
    ],
  };
}

export function createDemoDashboard(accountId = DEFAULT_ACCOUNT_ID): DashboardBundle {
  const nowSec = Math.floor(Date.now() / 1000);
  const heroIds = DEMO_HEROES.map((h) => h.id);
  const heroMap: Record<number, HeroInfo> = {};
  for (const h of DEMO_HEROES) {
    heroMap[h.id] = h;
  }

  return {
    syncedAt: new Date().toISOString(),
    accountId,
    source: 'demo',
    player: {
      profile: {
        account_id: accountId,
        personaname: `Player #${accountId}`,
      },
      rank_tier: 71,
      computed_mmr_turbo: 3995,
    },
    modes: {
      turbo: buildDemoModeDataset(nowSec, heroIds, 'turbo'),
      ranked: buildDemoModeDataset(nowSec, heroIds, 'ranked'),
    },
    heroMap,
    itemMap: {},
  };
}
