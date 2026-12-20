# rwnd.tv

[![CI](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/ci.yml/badge.svg)](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/ci.yml)
[![CodeQL](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/codeql.yml/badge.svg)](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/codeql.yml)
[![Dependabot Updates](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/dependabot/dependabot-updates/badge.svg)](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/dependabot/dependabot-updates)
[![Release](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/release.yml/badge.svg)](https://github.com/rwnd-tv/rwnd.tv/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

rwnd.tv (rewind dot tv) is an open source, self-hosted app for tracking the TV shows and movies you watch: a replacement for [trakt.tv](https://trakt.tv) that you run yourself.

> **Built with Claude Code.** This project's author isn't a web developer and is building rwnd.tv with Claude Code, in the open, from the start. See [docs/vision.md](docs/vision.md) for the full story and intent.

## Support

This is a personal project, built for my own use and shared as is. I don't offer support, and may not respond to issues or pull requests. There's no public rwnd.tv service to sign up for: the instance at [rwnd.tv](https://rwnd.tv) is private.

You're welcome to run it yourself, fork it, and change it however you like under the [MIT license](LICENSE). Docker images are published for my own deployment and are free to use, with no promise of future releases or timely security fixes. If you rely on it, keep your own backups and be prepared to maintain your own copy.

## Status

**v1.3.16: ready for real use, M1–M6 all done.** Local accounts, search and manual logging, Trakt/CSV import, watchlists and ratings, admin user-management with an owner role and bulk actions, IMDb deep links, personal webcal/iCal calendar feeds for watch history, upcoming episodes, and movie release dates, an in-app Calendar page built on that same data, a Stats page covering totals, time watched, top shows/movies, and viewing-pattern breakdowns, automatic scheduled whole-database backups (plus owner-only restore automation) with admin-editable retention and status, and Plex/Jellyfin/Emby/Tautulli webhook ingestion, all backed by a full OWASP ASVS 4.0.3 Level 1 security review. Kodi webhook ingestion (it has no native webhook support, so needs an addon-based approach) is a separate, unscheduled follow-up. See [docs/ROADMAP.md](docs/ROADMAP.md) for the full history and what's next.

## Screenshots

<table>
<tr>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/dashboard-en-US-dark.webp"><img src="docs/screenshots/dashboard-en-US-light.webp" alt="Dashboard: search, Continue Watching, and recent History"></picture>
<br><sub>Dashboard, full size: <a href="docs/screenshots/dashboard-en-US-light.webp">light</a> · <a href="docs/screenshots/dashboard-en-US-dark.webp">dark</a></sub>
</td>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/shows-en-US-dark.webp"><img src="docs/screenshots/shows-en-US-light.webp" alt="TV Shows gallery, poster wall with watch progress"></picture>
<br><sub>TV Shows gallery, full size: <a href="docs/screenshots/shows-en-US-light.webp">light</a> · <a href="docs/screenshots/shows-en-US-dark.webp">dark</a></sub>
</td>
</tr>
<tr>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/show-detail-en-US-dark.webp"><img src="docs/screenshots/show-detail-en-US-light.webp" alt="A show page with seasons, progress, and rating"></picture>
<br><sub>Show page, full size: <a href="docs/screenshots/show-detail-en-US-light.webp">light</a> · <a href="docs/screenshots/show-detail-en-US-dark.webp">dark</a></sub>
</td>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/import-en-US-dark.webp"><img src="docs/screenshots/import-en-US-light.webp" alt="Import page: Trakt account, Trakt export file, or rwnd.tv export file"></picture>
<br><sub>Import, full size: <a href="docs/screenshots/import-en-US-light.webp">light</a> · <a href="docs/screenshots/import-en-US-dark.webp">dark</a></sub>
</td>
</tr>
<tr>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/calendar-en-US-dark.webp"><img src="docs/screenshots/calendar-en-US-light.webp" alt="Calendar page: a forward-looking agenda of upcoming episodes, grouped by day"></picture>
<br><sub>Calendar, full size: <a href="docs/screenshots/calendar-en-US-light.webp">light</a> · <a href="docs/screenshots/calendar-en-US-dark.webp">dark</a></sub>
</td>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/history-en-US-dark.webp"><img src="docs/screenshots/history-en-US-light.webp" alt="History: every watch, rating, watchlist add and drop in one timeline"></picture>
<br><sub>History, full size: <a href="docs/screenshots/history-en-US-light.webp">light</a> · <a href="docs/screenshots/history-en-US-dark.webp">dark</a></sub>
</td>
</tr>
<tr>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/stats-en-US-dark.webp"><img src="docs/screenshots/stats-en-US-light.webp" alt="Stats: a year's totals, monthly activity, and a day-of-week/hour-of-day heatmap"></picture>
<br><sub>Stats, full size: <a href="docs/screenshots/stats-en-US-light.webp">light</a> · <a href="docs/screenshots/stats-en-US-dark.webp">dark</a></sub>
</td>
<td align="center">
<picture><source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/movies-en-US-dark.webp"><img src="docs/screenshots/movies-en-US-light.webp" alt="Movies gallery, poster wall with ratings"></picture>
<br><sub>Movies gallery, full size: <a href="docs/screenshots/movies-en-US-light.webp">light</a> · <a href="docs/screenshots/movies-en-US-dark.webp">dark</a></sub>
</td>
</tr>
</table>

## Features

- **Accounts**: local accounts (Argon2id), admin-configurable registration (open / invite / closed), session list & revoke, optional TOTP two-factor authentication, "forgot password" and email verification (self-hosters bring their own SMTP relay)
- **Library**: search movies and TV episodes via TMDB and/or TheTVDB, log watches manually, poster-wall galleries for shows and movies with filters (genre, release year, rating, dropped) and twelve sort orders, per-episode progress, 5-star ratings, any number of named watchlists, and a unified Activity feed of every watch/rating/watchlist change
- **Calendar**: an in-app Calendar page over the same data the feeds serve, with a forward-looking Agenda list of what is still to come and a Month grid for a whole month at a glance, filterable by history, TV shows and films
- **Stats**: a `/stats` page covering totals, time watched, your top shows and movies, a year selector (doubling as a Year in Review recap), an activity-over-time chart, a day-of-week/hour-of-day heatmap, top genres, and a ratings histogram
- **Getting your data in and out**: Trakt import (OAuth device flow or a ZIP export upload, either works with no callback URL or reachable server), CSV import/export round-tripping the same open format, per-user backup/restore independent of a full database dump, automatic daily whole-database backups with an admin-editable daily/weekly/monthly retention policy, owner-only whole-database restore automation with an automatic pre-restore snapshot as a one-click undo point, and personal webcal/iCal calendar feeds (watch history, upcoming episodes, movie release dates) to subscribe to from Google/Apple/any other compatible calendar app
- **Automation**: Plex, Jellyfin, Emby and Tautulli webhook ingestion, each logging watches as they happen, with first-class multi-user support (each media-server account linked to its own rwnd.tv user); per-user API tokens back it
- **Instance**: light/dark/system theming, en-GB/en-US locales, a documented HTTP API (OpenAPI 3.1, session-gated Swagger UI at `/api/docs`), and an admin page (user management: a searchable/filterable/sortable list plus a per-user detail page with roles including an owner role immune to demotion, last login, sessions, password reset, account deletion, and bulk actions across several accounts at once; instance settings covering name, registration mode (open/invite/closed), the public admin contact email, and metadata-provider priority order; invite codes to create, list, and revoke when registration is invite-only; plus automatic-backup status, the retained dumps, and the retention policy, editable without shell access)

## Quick start

```sh
curl -O https://raw.githubusercontent.com/rwnd-tv/rwnd.tv/main/docker-compose.yml
curl -O https://raw.githubusercontent.com/rwnd-tv/rwnd.tv/main/.env.example
mv .env.example .env
# edit .env — see docs/self-hosting.md
docker compose up -d
```

Full instructions, configuration reference, and backup/upgrade notes: [docs/self-hosting.md](docs/self-hosting.md).

## Development

Requirements: Node.js ≥ 22, pnpm (`corepack enable`), and a PostgreSQL database to point at.

```sh
pnpm install
cp .env.example apps/api/.env   # fill in DATABASE_URL, TMDB_API_KEY and/or TVDB_API_KEY
# .env.example is written for docker-compose (DATABASE_URL's host is `db`,
# only resolvable inside that network) — point DATABASE_URL at your own
# Postgres instead, and add CORS_ORIGINS=http://localhost:5173 so the Vite
# dev server (5173) can talk to the API (3000) across origins.
pnpm db:migrate
pnpm dev:api    # http://localhost:3000
pnpm dev:web    # http://localhost:5173, proxies /api to the API above
```

Other useful scripts: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. See [CONTRIBUTING.md](CONTRIBUTING.md) for the full list, including what CI additionally checks.

The project is a pnpm workspace:

| Path                | What                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api`          | Hono JSON API: auth, search, plays, OpenAPI spec at `/api/v1/openapi.json`, Swagger UI at `/api/docs` (both require a signed-in session) |
| `apps/web`          | React (Vite) single-page app                                                                                                             |
| `packages/db`       | Drizzle schema and migrations                                                                                                            |
| `packages/shared`   | Zod schemas and types shared by the API and web app                                                                                      |
| `tools/screenshots` | Playwright tool that captures the screenshots above; its own package, outside the pnpm workspace                                         |
| `docs/`             | Vision doc, roadmap, architecture decision records, self-hosting guide, security review record, and a running TODO log                   |

## Architecture decisions

Significant design choices and their reasoning are recorded in [docs/adr/](docs/adr/):

- [0001](docs/adr/0001-stack.md): TypeScript end-to-end, Hono API + React SPA, Postgres
- [0002](docs/adr/0002-metadata-provider.md): pluggable metadata provider, TMDB first
- [0003](docs/adr/0003-auth-model.md): local accounts with an OIDC-ready credentials table
- [0004](docs/adr/0004-trakt-import.md): Trakt import via OAuth device flow
- [0005](docs/adr/0005-metadata-refresh.md): cached season metadata, with a scheduled refresher
- [0006](docs/adr/0006-multi-provider-metadata.md): multi-provider metadata plumbing
- [0007](docs/adr/0007-security-posture.md): security posture and trust model (M3 review)
- [0008](docs/adr/0008-database-backups.md): automatic whole-database backups via `pg_dump`, matched to the server's version at runtime

## Contributing

Forking is the best way to take rwnd.tv in your own direction. Issues and pull requests are open, but may not get a response (see [Support](#support)); [CONTRIBUTING.md](CONTRIBUTING.md) covers how to work on the code. Please also read the [Code of Conduct](CODE_OF_CONDUCT.md).

## Metadata attribution

<img src="apps/web/public/attribution/tmdb-logo.svg" alt="" height="24"> This product uses the TMDB API but is not endorsed or certified by TMDB.

Metadata provided by [TheTVDB](https://www.thetvdb.com/). Please consider adding missing information or subscribing.

## Trademarks

<img src="apps/web/public/attribution/plex-icon.png" alt="" height="20"> <img src="apps/web/public/attribution/jellyfin-icon.svg" alt="" height="20"> <img src="apps/web/public/attribution/emby-icon.png" alt="" height="20"> <img src="apps/web/public/attribution/tautulli-icon.png" alt="" height="20"> rwnd.tv is not affiliated with, endorsed by, or sponsored by Plex Inc., Jellyfin, Emby, or Tautulli. Logos and trademarks are property of their respective owners.

## License

[MIT](LICENSE)
