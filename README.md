# Watch Me Suck — Dota 2 Stats Dashboard

Statistik-Dashboard für Dota 2 (vorkonfiguriert für Account-ID **`33478347`**), das direkt über **GitHub Pages** gehostet wird und automatisch über die **OpenDota API** aktualisiert wird.

## Features
- **Übersicht & KPIs**: Gesamt-Winrate, letzte 20 Spiele, aktuelle & beste Streak, Ø KDA, Ø GPM/XPM, Radiant vs. Dire.
- **Charts**: Rollierende 10-Spiele-Formkurve, GPM/XPM-Verlauf, Winrate nach Spieldauer und Wochentag.
- **Match-Historie**: Suche & Filter (Hero, Sieg/Niederlage, Ranked/Unranked) + Klick auf ein Match für 5v5-Scoreboard, Items & OpenDota Replay-Parse.
- **Heroes & Mitspieler (Peers)**: Sortierbare Hero-Statistiken und Team-Winrate mit häufigen Mitspielern.
- **Hybrid-Datenquelle**: Lädt voraggregierte Daten aus dem GitHub-Actions-Sync (`public/data/dashboard.json`) und unterstützt zusätzlich Live-Aktualisierung direkt im Browser.

## Hosting auf GitHub Pages (einmaliges Setup)
1. Lege die Datei `.github/workflows/deploy.yml` mit folgendem Inhalt im Repository an:

```yaml
name: Sync OpenDota & Deploy GitHub Pages

on:
  push:
    branches: [main]
  schedule:
    - cron: '0 */6 * * *'
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: false

jobs:
  build-and-deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - name: Sync OpenDota stats for account 33478347
        env:
          DOTA_ACCOUNT_ID: '33478347'
          DOTA_MATCH_LIMIT: '300'
        run: npm run sync
        continue-on-error: true
      - run: npm test
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
      - id: deployment
        uses: actions/deploy-pages@v4
```

2. Wähle in GitHub unter **Settings → Pages → Build and deployment** als Source **GitHub Actions** aus. Danach synchronisiert der Workflow deine OpenDota-Daten automatisch bei jedem Push auf `main`, alle 6 Stunden per Cron-Job und jederzeit manuell über *Run workflow*.

> **Hinweis:** In Dota 2 muss unter *Einstellungen → Soziales* die Option **„Öffentliche Spieldaten teilen“ (Expose Public Match Data)** aktiviert sein, damit neue Matches von OpenDota erfasst werden.

## Optional: Lokal starten
```bash
npm install
npm run sync   # lädt aktuelle OpenDota-Daten nach public/data/dashboard.json
npm run dev    # startet den lokalen Dev-Server
```
