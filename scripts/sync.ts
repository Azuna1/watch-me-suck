import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { DEFAULT_ACCOUNT_ID } from '../src/config';
import { fetchLiveDashboard } from '../src/lib/opendota';

async function main() {
  const accountIdEnv = process.env.DOTA_ACCOUNT_ID;
  const accountId = accountIdEnv ? Number(accountIdEnv) : DEFAULT_ACCOUNT_ID;
  if (!Number.isInteger(accountId) || accountId <= 0) {
    throw new Error(`Ungültige DOTA_ACCOUNT_ID: ${accountIdEnv}`);
  }

  const matchLimit = Number(process.env.DOTA_MATCH_LIMIT ?? 300);
  console.log(`Synchronisiere OpenDota-Daten für Account ${accountId} (Limit: ${matchLimit} Matches)...`);

  const bundle = await fetchLiveDashboard(accountId, matchLimit);
  const syncedBundle = {
    ...bundle,
    source: 'synced' as const,
  };

  const outPath = resolve(process.cwd(), 'public/data/dashboard.json');
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(syncedBundle, null, 2), 'utf8');

  console.log(
    `Fertig! Turbo: ${syncedBundle.modes.turbo.matches.length} Matches / ${syncedBundle.modes.turbo.heroes.length} Heroes | Ranked: ${syncedBundle.modes.ranked.matches.length} Matches / ${syncedBundle.modes.ranked.heroes.length} Heroes nach ${outPath} geschrieben.`
  );
}

main().catch((err) => {
  console.error('OpenDota Sync fehlgeschlagen:', err);
  process.exit(1);
});
