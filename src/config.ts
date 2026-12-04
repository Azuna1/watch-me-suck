export const DEFAULT_ACCOUNT_ID = 33478347;
export const DEFAULT_ROLLING_DAYS = 365;

export const OPENDOTA_API_BASE = 'https://api.opendota.com/api';
export const STEAM_CDN_BASE = 'https://cdn.cloudflare.steamstatic.com';

export const DOTABUFF_PLAYER_URL = (accountId: number) =>
  `https://www.dotabuff.com/players/${accountId}`;

export const OPENDOTA_PLAYER_URL = (accountId: number) =>
  `https://www.opendota.com/players/${accountId}`;

export const OPENDOTA_MATCH_URL = (matchId: number) =>
  `https://www.opendota.com/matches/${matchId}`;

export const DOTABUFF_MATCH_URL = (matchId: number) =>
  `https://www.dotabuff.com/matches/${matchId}`;
