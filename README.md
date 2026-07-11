# League Match Tracker (React + Vite + Vercel API)

Diese Version ersetzt das alte Flask-Frontend durch eine React-App und nutzt eine API-Route, damit der Riot API Key nicht im Browser landet.

## Features

- Suche nach Spielern per Riot ID (`Name#Tag`)
- Anzeige der letzten 5 Matches
- Summoner-Profil (Name, Level, Icon)
- Zeit seit dem letzten Spiel
- Lokaler Betrieb mit `npm run dev`
- Deployment auf Vercel mit serverseitigem API-Endpoint

## Voraussetzungen

- Node.js 20+
- Riot API Key

## Lokale Entwicklung

1. Dependencies installieren:

```bash
npm install
```

2. `.env.example` nach `.env` kopieren und Key eintragen:

```text
RIOT_API_KEY=RGAPI-your-key-here
```

3. Dev Server starten:

```bash
npm run dev
```

Danach ist die App lokal unter der von Vite ausgegebenen URL erreichbar.

## Build

```bash
npm run build
npm run preview
```

## Vercel Deployment

1. Repository in Vercel importieren.
2. Environment Variable setzen:

```text
RIOT_API_KEY=RGAPI-your-key-here
```

3. Deploy starten.

Die API läuft auf Vercel über `api/last-matches.js`, das Frontend aus dem Vite Build (`dist`).
