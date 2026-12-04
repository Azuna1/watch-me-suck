import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { DEFAULT_ACCOUNT_ID, DEFAULT_ROLLING_DAYS } from '../src/config';
import { fetchLiveDashboard } from '../src/lib/opendota';
import type { ModeDataset } from '../src/types/dota';

function stripTimestamps(dataset: ModeDataset): ModeDataset {
  return {
    wl: dataset.wl,
    matches: dataset.matches.map(({ start_time: _st, ...rest }) => rest),
    heroes: dataset.heroes.map(({ last_played: _lp, ...rest }) => rest),
    peers: dataset.peers.map(({ last_played: _lp, ...rest }) => rest),
  };
}

async function main() {
  const accountIdEnv = process.env.DOTA_ACCOUNT_ID;
  const accountId = accountIdEnv ? Number(accountIdEnv) : DEFAULT_ACCOUNT_ID;
  if (!Number.isInteger(accountId) || accountId <= 0) {
    throw new Error(`Ungültige DOTA_ACCOUNT_ID: ${accountIdEnv}`);
  }

  const rollingDays = Number(process.env.DOTA_ROLLING_DAYS ?? DEFAULT_ROLLING_DAYS);
  if (!Number.isInteger(rollingDays) || rollingDays <= 0) {
    throw new Error(`Ungültige DOTA_ROLLING_DAYS: ${process.env.DOTA_ROLLING_DAYS}`);
  }
  console.log(
    `Synchronisiere OpenDota-Daten für Account ${accountId} (rollierende ${rollingDays} Tage)...`
  );

  const bundle = await fetchLiveDashboard(accountId, rollingDays);
  const syncedBundle = {
    ...bundle,
    source: 'synced' as const,
    modes: {
      turbo: stripTimestamps(bundle.modes.turbo),
      ranked: stripTimestamps(bundle.modes.ranked),
    },
  };

  const outPath = resolve(process.cwd(), 'public/data/dashboard.json');
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(syncedBundle), 'utf8');

  console.log(
    `Fertig! (${rollingDays}T) Turbo: ${syncedBundle.modes.turbo.matches.length} Matches / ${syncedBundle.modes.turbo.heroes.length} Heroes | Ranked: ${syncedBundle.modes.ranked.matches.length} Matches / ${syncedBundle.modes.ranked.heroes.length} Heroes nach ${outPath} geschrieben.`
  );
}

main().catch((err) => {
  console.error('OpenDota Sync fehlgeschlagen:', err);
  process.exit(1);
});
