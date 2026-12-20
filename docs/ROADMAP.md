# Roadmap

rwnd.tv is a personal project, so this roadmap follows its maintainer's own needs and nothing on it is a commitment. See [docs/vision.md](vision.md) for the intent behind the project, and [docs/adr/](adr/) for why specific technical choices were made.

## M1: Foundation & vertical slice ✅ done

Prove every layer works end to end, running as a real self-hosted deployment.

- [x] Local accounts (Argon2id), sessions, per-user API tokens, admin-configurable registration policy
- [x] Search movies and TV episodes via TMDB, log a watch, browse history
- [x] Docker image + `docker-compose.yml` for self-hosters; CI and a GHCR release pipeline
- [x] Deployed live at [rwnd.tv](https://rwnd.tv) (public) and dev.rwnd.tv (private, LAN-restricted), proving the same image serves both a production and a development instance side by side
- [x] Light/dark/system theming, i18n-ready UI (English shipped; a French translation was added speculatively and dropped 2026-08-23, see [TODO.md](TODO.md))
- [x] ADRs and a self-hosting guide

## M2: Get your data in ✅ done

- [x] **Trakt import**: history, ratings, and watchlist, matched against existing local records via `external_ids` (see [ADR 0002](adr/0002-metadata-provider.md) and [ADR 0004](adr/0004-trakt-import.md))
- [x] **TV Shows / Movies gallery pages**: a Plex-style poster wall of everything you've watched, with per-show watch progress backed by a cached (not live-fetched) episode-count refresher, see [ADR 0005](adr/0005-metadata-refresh.md). The Shows gallery also has a filter panel (genre include/exclude, a release-year range) and twelve sort orders (six fields × ascending/descending). Pulled forward the same way M2's `ratings`/`watchlist_items` tables were, since the import work made "now go look at what you've watched" the obvious next step.
- [x] **Plex webhook ingestion**: watches log themselves as you watch, authenticated via the per-user API tokens built in M1 for exactly this. Built on a source-agnostic core (entity resolution, token auth) so Jellyfin/Emby (shipped, M4) and Tautulli/Kodi (still open, see TODO.md) are each "one payload parser + one route," not a rework. Multi-user Plex servers are a first-class case, not an afterthought: each distinct Plex account seen on one webhook URL is linked to its own rwnd.tv user in Settings (no unreliable "account id 1 is the owner" guess, see TODO_ARCHIVE.md), and any watch that arrived while an account was still unlinked is retroactively logged the moment it's linked.
- [x] **Full data export**: a CSV per category (history/ratings/watchlist/dropped shows), zipped and downloadable from Settings > Database, an open format you can open in a spreadsheet or take to another tool, one of the project's stated aims from day one
- [x] **Trakt ZIP-upload import**: a second Trakt import path from the ZIP "Export now" gives on trakt.tv, alongside the existing OAuth-based import. Sidesteps Trakt's 2026 "Community App" policy, which caps free accounts at one connected third-party OAuth app at a time
- [x] **Profile pictures**: an uploaded avatar, or a generated initials/colour fallback, shown in the sidebar and Settings, so switching between accounts on a shared browser doesn't lose track of which one is active (see TODO_ARCHIVE.md)
- [x] **"Forgot password" / account recovery, and email verification**: outbound email (SMTP, self-hosters bring their own relay) plus a reset-token flow for local accounts, and (added to the same task once the email groundwork existed) a verification link sent on registration, shown on the Profile page (see TODO_ARCHIVE.md)
- [x] **Multi-provider metadata matching**: `MetadataProviderSource` widened off the old TMDB-only literal, a real reverse-lookup fallback (Trakt's `imdb`/`tvdb` ids via TMDB's `/find`) for the common case a `tmdb` id is missing or stale, `METADATA_PROVIDER` env var replaced by credential-derived + admin-configurable priority, and a "Metadata: TMDB" provenance indicator on show/movie pages, see [ADR 0006](adr/0006-multi-provider-metadata.md)
- [x] **TheTVDB as a real second metadata provider**: a full `TvdbProvider` against TheTVDB v4 API, cross-provider fallback for Trakt import matching (so a title TMDB has no entry for under any id, like Formula 1, can still resolve), and TVDB deep links/attribution logos on show/movie/season/episode pages

## M3: Ready for real use ✅ done

Core watch-logging is already solid (M1/M2 shipped local accounts, search,
manual logging, Trakt/CSV import, and Plex webhooks). M3 isn't about adding
every possible feature; it's closing the gap between "works" and "ready
for real users to actually adopt": the ratings/watchlist data import
already brings in becomes visible and usable, per-episode data is kept
accurate for real usage (not just as a side effect of specific actions),
the repo and self-hosting path read as current and actually work end to
end, and a security review + first tagged release mark the project as
genuinely production-ready.

- [x] **Watchlist and custom lists**: any number of named watchlists per user, plus the always-present, never-renameable/deletable Default list a one-click toggle on the show/movie page writes to. A title can sit on several lists at once; a custom-lists dialog manages the rest. A `/watchlists` page shows every list as a tile (cover art: the most recently added item, or a user-pinned one), each drilling into `/watchlists/{id}`'s gallery of that list's shows/movies. Watchlisted shows also feed the Dashboard's Upcoming row, even with no watch history. See TODO_ARCHIVE.md for the full design rationale.
- [x] **Ratings**: a 5-star picker for shows, movies and episodes, independent of watched status
- [x] **Proactive per-episode data resolution**, not just as a side effect of specific actions; shipped 2026-08-26, see TODO_ARCHIVE.md
- [x] **Fix known metadata accuracy bugs affecting real usage**: `airedEpisodeCount` for a currently-airing season, fixed 2026-08-26, see TODO_ARCHIVE.md
- [x] **Landing page**: a real explainer page for logged-out visitors at `/`: hero, features, self-host quick start, screenshot gallery, milestone status and FAQ, with sign-in/create-account and the FAQ's public-instance answer both gated on the instance's actual registration state (see TODO_ARCHIVE.md)
- [x] **Code review & tidy-up pass**: a tooling-floor hardening pass (type-checked lint, stricter tsconfig, `knip`, all wired into CI), splitting the 2,847-line `routes/library.ts` into `routes/library/{index,movies,queue,ratings,seasons,shared,shows}.ts`, a per-area review that found and fixed 37 duplicated lookup call sites plus a real schema-validation gap, and `apps/web`'s first component-testing infrastructure with exemplar tests. See TODO_ARCHIVE.md for the full breakdown and TODO.md's "Code review follow-ups" for what got logged rather than fixed inline.
- [x] **Full security review**: OWASP ASVS 4.0.3 Level 1 pass, ten staged commits. See [ADR 0007](adr/0007-security-posture.md) for the trust model and `docs/security/asvs-l1.md` for the full record. The one finding left open at the time (the live proxy's HTTP→HTTPS redirect, outside this repo) was closed 2026-08-30, see [ADR 0007](adr/0007-security-posture.md).
- [x] **Documentation & self-hosting readiness pass**: README/self-hosting.md/CONTRIBUTING/ADRs refreshed to reflect where the project actually is, a `tools/screenshots/` capture tool for both the README and landing page images, and the promotion procedure `docs/self-hosting.md#verifying-the-image` documents was exercised for real across v1.0.1–v1.0.3 (pull, revision-label check, cosign verify, deploy) on both dev and prod. See TODO_ARCHIVE.md.
- [x] Cut the first tagged release (`v1.0.0`), moving `:latest` off tracking `:edge`
- [x] **Redesign the History page as a full-width grid**, matching the Shows/Movies gallery treatment; shipped 2026-08-26 as the Activity page (merges watches, ratings, watchlist adds and drops into one feed)

## M4: Broader ingestion & upcoming episodes ✅ done

- [x] **Jellyfin/Emby webhook ingestion**: built on a newly source-agnostic core (entity resolution, per-user API token auth, and now a single `POST /webhooks/:source/:token` route dispatching per source) that Plex's own webhook (M2) previously ran alone. Both parsers were verified against real webhook deliveries, captured from ephemeral Jellyfin/Emby containers pointed at the real (read-only) Plex media library, before either shipped. See TODO_ARCHIVE.md.
- [x] **Tautulli webhook ingestion**: same source-agnostic core as Jellyfin/Emby above, with a self-hoster-pasted JSON template rather than a fixed payload shape, since Tautulli's webhook body is fully user-templated. The one non-mechanical part: Tautulli monitors a Plex server, so a self-hoster could otherwise link both `plex` and `tautulli` against the _same_ server and have every watch double-logged; a physical-server identity (Plex's `Server.uuid`, confirmed to match Tautulli's own `{server_machine_id}`) is captured on each account link and checked at link time, refusing the second link rather than deduplicating after the fact. Kodi remains open (see TODO.md): it has no native webhook support at all, so it needs an addon-based approach instead.
- [x] **Automatic, scheduled backup of the entire database**: a daily in-process `pg_dump`, gzipped, gated on `DATABASE_BACKUP_DIR`, under an admin-editable daily/weekly/monthly retention policy (originally a flat "keep newest 7," retired in favor of the tiered policy the same milestone). Automates what `docs/self-hosting.md` documented as a manual step, and stays distinct from the per-user Settings > Database feature. An older backup restores onto a newer version, since the dump carries its schema and the app's migrations carry it forward. An `/admin` panel shows the last backup, the retained dumps, and the current policy, all editable without shell access. See [ADR 0008](adr/0008-database-backups.md) and TODO_ARCHIVE.md.
- [x] **Calendar of upcoming episodes**: rescoped as personal webcal/iCal subscription feeds instead of an in-app view — a History and a TV Shows feed per user, each customizable in Settings → Calendar feeds, pasted into Google Calendar, Apple Calendar, Thunderbird, or any other webcal-compatible app. A Movies feed and an in-app UI that consumes these same feeds were both deferred at the time; see TODO_ARCHIVE.md. The Movies feed itself shipped shortly after (region-aware release dates, resolved per user locale), also see TODO_ARCHIVE.md. The in-app UI itself (a merged Agenda/Month calendar at `/calendar`) shipped 2026-09-06, also see TODO_ARCHIVE.md.
- [x] **Admin UI for managing user accounts**: a new `/admin` page lists every user (role, last login, email-verified and MFA status), and lets an admin promote/demote, view and revoke a user's sessions, trigger a password-reset email (never set a password directly), or delete an account. A new `users.last_login_at` column backs "last login" (not derived from `sessions`, which loses that history on logout/expiry). The old blanket "admins can't delete themselves" rule (`DELETE /auth/me`) was replaced by a real invariant, `lib/admins.ts#assertNotLastAdmin`: an instance can never reach zero admins, enforced transactionally on both the self-service and admin-triggered paths. See TODO_ARCHIVE.md.
- [x] **Bulk select/actions on the admin Users list**: mass delete, password reset, session revoke, and promote/demote, all four in one pass, building on the summary-row shape the per-user detail page split left `UsersPanel.tsx` with. A client-side loop over the existing single-item routes rather than a new bulk API endpoint; the acting admin's own account is excluded from every bulk action, and a per-account refusal (the owner's account, an account with no local credential) is reported once the batch finishes rather than failing the whole selection. See TODO_ARCHIVE.md.
- [x] **An "owner" role, immune to demotion/removal by other admins**: the admin UI above stopped an instance reaching zero admins, but not a rogue or compromised admin demoting every _other_ admin down to `user` one at a time and ending up sole admin, fully within the rules as they stood. A third role, `owner`, exactly one at a time: `PATCH`/`DELETE /admin/users/{id}` both refuse to touch the owner regardless of who's asking, and the role only ever moves via a new self-service `POST /auth/me/transfer-ownership` (Account page, password re-proof, target must already be an admin), which demotes the outgoing owner to a plain admin in the same atomic step. The very first account (`POST /setup`) is now the owner; existing instances (dev and prod both already had an admin) got a one-time backfill promoting their oldest admin. See TODO_ARCHIVE.md and [ADR 0007](adr/0007-security-posture.md)'s addendum.
- [x] **IMDb deep link on show/movie/episode pages**: a plain text "IMDb" link (not a logo, IMDb's terms forbid that without written permission, unlike TMDB/TVDB), no rating badge. Extended to episode pages during scoping, not just show/movie as originally scoped; see TODO_ARCHIVE.md.

## M5: Mobile quality, defaults, and hardening follow-ups ✅ done

- [x] **Security hardening follow-ups from the M4 review**: URL-encode external ids interpolated into TMDB/TVDB request paths; fix `serializeCalendarFeed` 500ing on a since-rotated `ENCRYPTION_KEY`; give `trakt.ts`'s token refresh a friendly reconnect message instead of a raw crypto error; add full structured request logging (the one gap the M3 ASVS review left deliberately open). See [TODO.md](TODO.md).
- [x] **Maintainability / tidy-up pass**: the six reuse/simplification cleanups logged from the M4 review's `/code-review high` pass (shared poster+text layout, `useCopyFeedback` hook, shared local-date parsing, config-driven calendar settings forms, a `CollapsiblePanel` component, consolidated `InstanceSettingsPanel` form state); investigating and fixing the two-backups-per-day bug before building on top of the same scheduler; a cross-process concurrent-run guard on the scheduled backup; a manual "back up now" button (restore automation stays separately deferred per [ADR 0008](adr/0008-database-backups.md)); showing what actually changed (not just counts) in the backup Diff dialog; rewording the daily-retention label to "keep one backup per day" plus the matching per-day de-dup the label implies. See [TODO.md](TODO.md).
- [x] **Small correctness and default-behavior fixes**: default History's Filters > Type to "Watched" only; default the TV Shows and Films calendar feeds to "include everything I've ever watched" instead of "upcoming only"; block rating anything that hasn't aired/released yet (client and server); reconcile season/episode pages' live provider fetch back into the local `episodes` row instead of letting it drift. See TODO_ARCHIVE.md.
- [x] **Mobile & responsive UI pass**: an audit of the whole app at real phone viewport widths (only 10 of the app's `.tsx` files used any responsive breakpoint before this), plus sticky filter/sort bars on TV Shows, History, and a Watchlist's detail page (shipped 2026-09-20). The audit's eight logged findings (sidebar overlay opening by default, undersized touch targets, non-wrapping detail action rows, an unreadable Calendar Month grid, hidden admin badges, wrapping sticky toolbars, and two arithmetic-only fixes for a dialog and the landing page) all fixed 2026-09-21; see [TODO_ARCHIVE.md](TODO_ARCHIVE.md). Two of those eight couldn't be live-verified below this environment's ~501px browser-automation floor and are pending a real-phone spot check. The rest of the UI-polish batch bundled alongside this shipped already: an inset dropdown arrow on `<select>` controls, only showing the tick on "Watched" buttons once actually watched, removing the calendar month grid's now-redundant selected-day panel, and making each Calendar feeds row collapsible (collapsed by default). See [TODO.md](TODO.md) and [TODO_ARCHIVE.md](TODO_ARCHIVE.md).
- [x] **Landing page copy pass**: rewrote the "Honestly:" callout (dropped "young" and its apologetic framing, not just the one word); dropped the FAQ's Kodi mention now that shipping it is increasingly uncertain; retitled "What works today" to "Features" and re-picked a set that better represents the project now that M4 is done, not just table-stakes basics. Added M5 to the "Where the project actually is" status section once M5 itself was actually finishing, rather than guessing its wording earlier while it was still moving; written as done, not in-progress, since the milestone-wide review was happening the same evening. See [TODO_ARCHIVE.md](TODO_ARCHIVE.md).

## M6: Stats and insights ✅ done

Scoped and planned with James 2026-09-22: intended as the last milestone
before a longer pause on active development, so alongside its headline
feature it also bundles the accumulated quick-fix polish and two gaps
that matter most when nobody is actively maintaining an instance
(database restore automation, a configurable landing page). Full plan at
`C:\Users\James\.claude\plans\wise-tinkering-charm.md`.

- [x] **Stats and insights**: the reason to log anything in the first
      place. A new `/stats` page, built in three stages so the riskiest
      part (the runtime-estimation math behind "time watched") shipped and
      got verified before the rest layered on. See
      [TODO_ARCHIVE.md](TODO_ARCHIVE.md).

      - [x] Stage 1 (spine): totals, time watched, top-10 shows/movies,
            all-time only. Shipped 2026-09-22, commits `ceb5070`/`27c8313`.
      - [x] Stage 2: a year selector (doubling as the "Year in Review"
            recap originally asked for), an activity-over-time chart, and
            `GET /stats/timeline`. Shipped 2026-09-22, verified against
            real data on dev.rwnd.tv.
      - [x] Stage 3: a day-of-week/hour-of-day heatmap, top genres, and a
            ratings histogram. Shipped 2026-09-22, verified against real
            data on dev.rwnd.tv (the ratings section tested live by rating
            and un-rating a title, since the reference account had none).

- [x] **Database restore automation**: reverses [ADR 0008](adr/0008-database-backups.md)'s
      "restore stays manual" call, which already recorded James's
      2026-09-10 disagreement as an open question. Redesigned during M6
      planning to be entrypoint-driven (a marker file checked before
      migrations run, not a simple in-app route performing its own schema
      drop) after research found the obvious approach would either fail
      outright or could leave the database empty on a failed restore. The
      milestone's highest-risk piece. Shipped and verified live on
      dev.rwnd.tv 2026-09-23: a real restore (undone via its own automatic
      pre-restore snapshot), a truncated/corrupt dump correctly rejected
      before anything restarted, and a dump that passes pre-flight but
      fails mid-transaction correctly rolled back with data untouched. That
      last case also caught a real bug live (a broken-pipe error masking
      psql's actual failure message) and fixed it. See
      [ADR 0008](adr/0008-database-backups.md)'s 2026-09-22 update for the
      full design.
- [x] **Configurable landing page for self-hosted instances**: a new
      admin-editable `landingMode: 'marketing' | 'login'` setting (Admin >
      Instance settings) so a self-hoster's `/` can skip rwnd.tv's own
      marketing page and go straight to `/login`. Defaults to `'marketing'`,
      so rwnd.tv's own instances are unaffected. See TODO_ARCHIVE.md.
      The landing page and this setting were both removed 2026-12-20, when
      the project became a personal one with no public service to promote
      (see [vision.md](vision.md)); `/` now always goes to sign-in.
- [x] **Quick-fix polish**: explain invite-only mode on the Create an
      account screen; fold the remaining duplicate `PlusIcon` copies into
      the shared one; watchlist detail page year/rating sort+filter
      (status filter split off, deferred beyond M6 - see
      [TODO.md](TODO.md)). All three shipped 2026-09-22. See
      [TODO_ARCHIVE.md](TODO_ARCHIVE.md).

      The fourth original item, investigating whether `resolveSeason`'s
      runtime upsert is actually stale-prone, is done too: a 2026-09-22
      sample against dev.rwnd.tv found real drift (~3.3%, TMDB correcting
      runtimes after the fact). Un-M6'd rather than fixed here, since a
      real fix is a runtime-provenance design question, not a quick-fix -
      see [TODO.md](TODO.md).

- [x] **Milestone-wide code review & security pass**: one `/code-review high`
      pass over the diff since M5's closing tag (`v1.2.0`), plus a
      manual ASVS-style security pass giving particular attention to the
      new restore mechanism (marker-file trust boundary, pre-flight
      checks, `requireOwner`+typed-confirm+password gating), per
      [CLAUDE.md](../CLAUDE.md)'s "Closing out a milestone" rule. The
      security pass found nothing meeting its HIGH/MEDIUM+confidence bar.
      The code review found and fixed, inline, all 10: two real
      correctness bugs in the restore's crash-recovery bookkeeping (a
      leftover `.attempted` marker could overwrite an already-successful
      restore's result as `failed`; a failed pre-restore snapshot could
      still report a snapshot filename that was never written), a lock
      race letting the scheduled backup start (and be killed mid-write) in
      the restore route's exit delay, a confirmed behavior regression
      where the shared runtime-fallback extraction silently changed the
      already-shipped (M4) History/.ics calendar feed's movie default from
      30 to 90 minutes (kept as 90 - the M6-reasoned value - and locked in
      with an explicit test and doc comment rather than reverted), plus
      six lower-severity duplication/efficiency cleanups (a
      three-times-repeated Postgres version probe, duplicated child-process
      spawn boilerplate between the backup and restore paths, a hand-rolled
      polling loop replaced with the app's existing React Query
      `refetchInterval` pattern, unmemoized heatmap formatters, and
      `docker-entrypoint.sh` no longer spawning Node on every ordinary boot
      just to check for a restore marker that's almost never there). Full
      suite (`apps/api` + `apps/web`) green throughout.

## Not yet scheduled

Ideas that have been considered but have no milestone, and may never be built: OIDC login (the `user_credentials` schema was designed for this from M1, see [ADR 0003](adr/0003-auth-model.md)), additional locales beyond English, mobile-friendly PWA installability, public/shareable profile pages.
