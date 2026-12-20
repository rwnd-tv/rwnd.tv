# TODO Archive

Completed items moved out of [TODO.md](TODO.md), same format and
grouping, sorted oldest to newest.

## Repo hygiene

- [x] **Code review follow-ups from the 2026-08-28 pass** (2026-08-28
      added, done 2026-08-28)\
      The 6 items logged from that pass (see "Code review & tidy-up pass"
      below), worked through as 5 staged commits, each verified against
      the full local integration suite: (A) unified
      `findNextUnwatchedEpisode`/`findNextAiringEpisode` behind a shared
      `scanSeasonsForEpisode` predicate, deduped watchlist add/remove and
      the `watchedRange` aggregate into `routes/library/shared.ts` (also
      adopted by `queue.ts`/`seasons.ts`), and parallelized the two detail
      routes' independent queries via `Promise.all`; (B) wired up
      `uuidSchema` at all 43 call sites and added `ratingValueSchema`,
      replacing 10 inline "1-10 int" rating shapes; (C) added the missing
      `userId` indexes on `sessions`/`apiTokens`/`emailVerificationTokens`/
      `emailChangeTokens` — `passwordResetTokens` deliberately excluded
      after confirming it's never actually queried by `userId`, unlike the
      other three; (D) converted the 5 M1 auth pages
      (Login/Register/Setup/ForgotPassword/ResetPassword) to `useMutation`
      and extracted a `resetAuthCache()` helper, used by `LoginPage.tsx`/
      `LogoutButton.tsx`/`DeleteAccountCard.tsx` (not `RegisterPage.tsx`/
      `SetupPage.tsx`, which only run half that sequence for a fresh,
      already-empty cache); (E) extracted a shared
      `components/library/WatchHistoryTable.tsx` used by all 4 detail
      pages (show/season/movie/episode), unifying two different delete-
      mutation shapes behind an explicit `onDeleteSelected(ids, onSuccess)`
      callback, plus its own exemplar test — which surfaced that jsdom
      still doesn't implement `HTMLDialogElement.showModal()`/`close()` at
      all, fixed with a small polyfill in the shared web test setup
      (`apps/web/src/test/setup.ts`) rather than working around it
      per-test. Deployed to dev.rwnd.tv and manually smoke-tested after D
      (all 5 auth flows) and E (select-then-delete on all 4 detail-page
      types, live — a throwaway account created, exercised, and deleted
      afterward). The `ShowsPage.tsx`/`MoviesPage.tsx` sort/filter-cookie
      duplication flagged alongside item E was picked up separately, same
      day — see the next entry.

- [x] **`ShowsPage.tsx`/`MoviesPage.tsx` filter-cookie dedup** (2026-08-28
      added, done 2026-08-28)\
      The one item left open from the pass above. Fresh read of both files
      (not the earlier pass's summary) confirmed the shareable part was
      narrower than it first looked: 7 cookie-backed filter fields (genre,
      release year, TMDB rating, my rating + unrated mode, watched year +
      unknown mode) plus the library-derived ranges/genre list they're
      seeded from — `filtersOpen` and the plain title-filter text too.
      Extracted to a new `lib/use-library-filter-state.ts` hook,
      parameterized on a `cookiePrefix` so it reproduces each page's
      existing cookie names exactly (no stored preference invalidated).
      Deliberately left alone: `sortBy` (the two pages' sort-key sets
      differ enough not to be worth forcing together), the filter pipeline
      itself (Shows interleaves two extra status/dropped steps), and all
      JSX/per-item tile rendering — genuinely different, not accidental
      duplication. Added `use-library-filter-state.test.ts` via
      `renderHook` (first hook-only test in this codebase). Deployed to
      dev.rwnd.tv and manually verified live on both `/shows` and
      `/movies`: genre include/exclude actually narrows the results, the
      TMDB-rating slider's derived min/max matched the two watched movies
      exactly, Reset restored the library-derived defaults, and a genre
      filter survived a page reload via its cookie.

- [x] **Code review & tidy-up pass** (2026-08-28 added, done 2026-08-28) — M3\
      James, 2026-08-28: wanted a dedicated code-quality pass before the
      first tagged release. Done as four staged commits, each verified
      against the full local integration suite: (1) hardened the tooling
      floor — `typescript-eslint`'s type-checked rules, `--max-warnings 0`,
      stricter `tsconfig.base.json` flags, and `knip`, all wired into CI,
      plus fixing everything they surfaced (5 Hono middleware functions,
      ~16 web components' promise handling, a handful of dead exports);
      (2) split `routes/library.ts` (2,847 lines, 35 routes) into
      `routes/library/{shows,movies,seasons,ratings,queue}.ts`, verified
      as a lossless move via a byte-identical OpenAPI diff; (3) a per-area
      code review (API/web/shared+db) that found and fixed 37 duplicated
      lookup call sites, a `packages/shared` barrel over-export, a
      duplicated enum, and a real schema-validation gap — see "Code
      review follow-ups" below for what got logged instead of fixed
      inline; (4) stood up `apps/web`'s first-ever component-testing
      infrastructure (jsdom + Testing Library) plus exemplar tests,
      including one that found a real UI inconsistency (RegisterPage's
      error alert renders in a different place depending on registration
      mode) while being written.

- [x] **Review Dependabot PRs** (2026-08-09 20:40)\
      8 open, incl. `node` 22→26-alpine again — that exact bump broke
      the Docker image build silently last time
      (`corepack: not found`); confirm the `docker build .` CI step
      actually catches it before merging. Done: fixed the Dockerfile
      (corepack is no longer bundled with Node ≥25, install it
      explicitly) and merged 8 PRs; #7 stays open, blocked on TS 7.

- [x] **`release.yml`'s `cleanup` job can delete another concurrent run's
      not-yet-merged digests** (2026-08-30 added, fix shipped 2026-08-31,
      confirmed 2026-09-01)\
      Found cutting v1.0.1: pushing a commit to `main` and then
      immediately tagging `v1.0.1` against it triggers two `Release` runs
      at once (one per trigger: `push: branches` and `push: tags`). Both
      build their own per-platform images and push them by digest,
      untagged, until their own `merge` job ties them into a manifest
      list. `cleanup` (`needs: merge`) deletes _every_ untagged package
      version unconditionally, so if run A's `merge`+`cleanup` finish
      while run B's images are still untagged (B's own `merge` hasn't run
      yet), A's cleanup deletes B's images out from under it. Confirmed
      live: `v1.0.1`'s tag-triggered run failed 3 times in a row on
      `docker buildx imagetools create` with `... not found` (a different
      digest each time), while the concurrent `main`-push run for the
      same commit succeeded end to end including cleanup.\
      **Fix shipped 2026-08-31**: `concurrency.group` changed from
      `release-${{ github.ref }}` to `release-${{ github.workflow }}`
      (global rather than per-ref), so a `main` push and a version-tag
      push now fully serialize instead of running concurrently.\
      **Confirmed 2026-09-01, cutting v1.0.5**: pushed the version-bump
      commit and its tag together (`git push origin main v1.0.5`), the
      exact double-trigger shape that broke v1.0.1. Both `Release` runs
      appeared (`push: main`, `push: tags v1.0.5`); the tag-triggered one
      ran first and completed end to end, and the `main`-push one sat
      `pending` the whole time rather than racing it, only starting once
      the first fully finished (including its own `cleanup`). Both
      completed successfully with no digest-not-found failures. The fix
      holds under a real double-trigger, not just the documented
      concurrency-group semantics it was reasoned from.

- [x] **Six reuse/simplification cleanups from the M4 review's milestone-wide `/code-review high` pass** (2026-09-15 19:53
      added, done 2026-09-16)\
      All six landed as one commit each, in dependency order (the
      collapsible-panel and Instance-settings items both touch
      `InstanceSettingsPanel.tsx`, done in that order rather than
      interleaved): (1) a shared `components/library/DetailHeader.tsx`
      replacing the poster/still+text layout duplicated across
      Show/Season/Movie/Episode detail pages, breakpoint kept as a prop
      (`sm` vs `lg`) rather than unified, since the inconsistency predates
      this cleanup and belongs to M5's mobile pass to resolve; (2) a
      `useCopyFeedback()` hook replacing five hand-rolled clipboard
      "Copied!" state machines, covering both the boolean and keyed-by-id
      shapes those five sites needed; (3) `lib/date.ts`'s `parseLocalDay`
      absorbing `calendar-shared.ts`'s duplicate of the same
      UTC-midnight-off-by-one-avoiding idiom; (4) `CalendarFeedsPanel.tsx`'s
      three near-identical per-feed-type settings forms replaced by one
      `FeedSettingsForm` driven by a `FEED_FIELDS` config map; (5) a
      `components/ui/CollapsiblePanel.tsx` replacing 27 hand-rolled
      `Card`+`details`/`summary`+chevron instances across 22 files
      (`open`/`onOpenChange` props rather than owning `usePanelOpen`
      itself, since `ImportProgress.tsx` force-opens its own panel from an
      effect; a `tone` prop for `DeleteAccountCard`'s red styling; a
      `divider` prop for the four Import panels that never had one); (6)
      `InstanceSettingsPanel.tsx`'s three individual `useState` fields
      consolidated into one `InstanceSettingsForm` object, `priorityOrder`
      and `error` deliberately left separate (different lifecycle/
      authority and mutation-state-vs-form-state reasons respectively) —
      preceded by a characterisation test
      (`InstanceSettingsPanel.test.tsx`, 8 cases) written and verified
      green against the *pre*-refactor component, then confirmed to pass
      completely unmodified against the refactored one. Verified after
      every commit: `pnpm format:check`/`lint`/`-r typecheck`/`knip`, the
      full `apps/web` test suite (191 tests by the end), and a final full
      monorepo suite against a throwaway Postgres container. Deployed to
      dev.rwnd.tv and manually clicked through all six touched areas
      before closing this out. Surfaced one new bug along the way
      (`InstanceSettingsPanel`'s render-phase re-seed discarding unsaved
      edits on a metadata-provider reorder) — deliberately not fixed here,
      logged as its own `docs/TODO.md` item instead.

- [x] **Fix `InstanceSettingsPanel`'s render-phase re-seed discarding unsaved edits on a metadata-provider reorder** (2026-09-16
      added, fixed 2026-09-16)\
      Root cause (see the item above): `usePublicSettings` has no
      `staleTime`, so the priority-reorder mutation's own
      `invalidateQueries` triggers a refetch, and the re-seed logic used
      to copy every field from that fresh response into the form —
      including fields nothing had actually changed — overwriting
      whatever the admin was mid-typing elsewhere.\
      James proposed the fix directly rather than picking from the three
      options first drafted: compare each field's freshly-fetched value
      against what THAT field was last synced from (not against the
      form's current value). A refetch that brings back the same value a
      field already had leaves an in-progress edit to it alone; a refetch
      that brings back a genuinely different value (a real change made
      elsewhere) still overwrites the edit. This is a materially better
      rule than the "gate the whole re-seed on any field being dirty"
      approach floated first, which would have also suppressed genuine
      external changes to unrelated fields for as long as anything else
      in the form was mid-edit.\
      The characterisation test written for the original consolidation
      (`InstanceSettingsPanel.test.tsx`) was rewritten in place rather
      than left pinning the old buggy behavior: one test now confirms an
      edit survives a same-value refetch, one confirms the reorder
      specifically doesn't clobber an unrelated field, and one confirms a
      genuinely different incoming value still wins over local edits.
      Verified: `format:check`/`lint`/`-r typecheck`/`knip`, full
      `apps/web` suite (193 tests).

- [x] **Em-dashes in `docs/TODO.md` and `docs/adr/0007-security-posture.md` violate CLAUDE.md's prose-style rule** (2026-09-21 added, M5 review, fixed 2026-09-21)\
      CLAUDE.md's "Prose style in docs" section is explicit that
      `docs/TODO.md` is not exempt ("it's actively read, so it follows the
      same rule as everything else above"), and `docs/adr/` isn't exempt
      either (only `docs/TODO_ARCHIVE.md` is). Found, via `grep -c
      "—"`, 25 instances in `docs/TODO.md` and 14 in
      `docs/adr/0007-security-posture.md`, added across several earlier
      M5 commits (the security-hardening follow-ups and the M4-review
      write-up).\
      Fixed with a real read-through per instance rather than a
      mechanical find-and-replace, picking whichever of colon, semicolon,
      comma, parentheses, or a separate sentence read best for that
      sentence. One instance intentionally remains in `docs/TODO.md`: the
      literal glyph quoted above.

## Open questions / not yet decided

- [x] **Local dev-loop** (2026-08-09 20:40)\
      Decide whether to restand a dedicated dev Postgres +
      `pnpm dev:api`/`dev:web`, or keep testing against `dev.rwnd.tv`
      as the default. Done: installed Docker Engine in WSL2 (Ubuntu, no
      Docker Desktop), enabled mirrored networking + `vmIdleTimeout=-1`
      in `.wslconfig`, and a dev-only Postgres container
      (`network_mode: host` — Docker's port-publishing NAT doesn't work
      reliably under mirrored networking, host mode sidesteps it; the
      compose file itself is kept local at `~/rwnd-tv-dev/` inside WSL,
      not in the repo). Confirmed working end to end with a real login.

## UI polish

- [x] **Inset the dropdown arrow on `<select>` controls** (2026-09-06 added, done 2026-09-20)

      The shared `Select.tsx`'s native browser arrow sat flush against the
      control's right edge, tighter than the `px-3` text padding used
      elsewhere. Fixed with `appearance-none` plus an absolutely-positioned
      `ChevronDownIcon` overlay (`pointer-events-none`, `right-3`, matching
      the text padding) rather than a CSS background-image data URI —
      reuses the existing shared icon (theme-correct via `currentColor`)
      instead of duplicating it as an inline SVG background that can't pick
      up CSS custom properties. The one-off `<select>` in
      `PreferencesCard.tsx` (locale picker) was folded into `Select.tsx` at
      the same time rather than getting its own fix, closing the TODO's
      "worth folding the latter in" note. Confirmed live on dev.rwnd.tv.

- [x] **Only show the tick on "Watched" buttons once the item is watched** (2026-09-06 added, done 2026-09-20)

      The four labeled Watched buttons (Movie/Show/Season/Episode detail
      pages) rendered their `CheckIcon` unconditionally next to the label;
      only the button's variant (primary vs. secondary) reflected watched
      state. Each now only renders the icon when the item is actually
      watched. Extended to `EpisodeCard.tsx`'s circular per-episode toggle
      too, on confirming with James: unlike the labeled buttons, the icon
      there is the button's only content when unwatched, so this leaves an
      empty circle in that state rather than the tick/count it showed
      before — an accepted tradeoff, not an oversight. Confirmed live on
      dev.rwnd.tv.

- [x] **Investigate: show page's Watched button can silently no-op when the show is actually fully watched** (2026-09-17 added, done 2026-09-20)

      Root cause (already found when this was logged): `ShowDetailPage.tsx`'s
      `fullyWatched`/`notAiredYet` keyed off `show.airedEpisodes`, a
      per-season aggregate (`seasons.airedEpisodeCount`) only ever
      populated by the background metadata refresher
      (`apps/api/src/metadata/refresh.ts`) — so a recently-added or
      currently-airing show could sit with every actually-aired episode
      watched but still read as "not fully watched" until the sweep caught
      up.

      Took the "more correct" of the two candidate directions logged at
      the time (checking real per-episode aired status, not the possibly-
      stale cache) rather than the cheaper UI-only fallback, with a bound
      on cost: `GET /library/shows/{slug}` (`apps/api/src/routes/library/
      shows.ts`) now self-heals any regular season still missing an
      aired-episode count at read time. A season superseded by a later one
      starting is inferred fully aired from its own `episodeCount` (no
      provider call); one with no air date yet, or a future one, is
      inferred as zero aired (also no call); only the single
      most-recently-started season — the one that might genuinely still be
      mid-run — gets an actual live `resolveSeason` call, the same one the
      season page and the background sweep already make. This bounds the
      fix to at most one provider call per show-detail view regardless of
      how many seasons are still uncached, rather than a full per-season
      live fetch on every view. Persisted back to `seasons.airedEpisodeCount`
      so it's a one-time heal, not a per-request cost.

      Regression test added (`apps/api/src/test/library.test.ts`)
      reproducing the exact stale-null scenario and confirming both the
      healed value and that it's persisted (a second request makes no
      further provider call). Full local suite green (906 passed, 12
      skipped) and confirmed live on dev.rwnd.tv.

- [x] **Remove the calendar month grid's selected-day panel** (2026-09-06 13:37 added, redirected to removal 2026-09-10, done 2026-09-20)

      James, 2026-09-10: doesn't serve a purpose any more, remove rather
      than fix (see TODO.md's own note on the bug this used to track — a
      `selectedDay` gone stale after navigating months). Removed
      `selectedDay`/`onSelectDay` and the day-number button's click handler
      from `CalendarMonthGrid.tsx` (the day number is now a plain,
      non-interactive `<span>`), along with the `<section>` panel below the
      grid and its `PosterGrid`/`CalendarEventTile` usage; matching
      `selectedDay` state and prop wiring dropped from `CalendarPage.tsx`.
      `CalendarMonthCellEntry`'s doc comment updated to point at the
      underlying episode/movie page instead of "the selected-day panel
      below."

      `CalendarMonthGrid.test.tsx` and `CalendarPage.test.tsx` both had
      tests exercising the removed panel (a click-to-open-then-check-
      empty-state test, and a click-to-reveal-a-spoiler test) — the former
      deleted outright, the latter rewritten to assert the month-grid cell
      shows the fallback title with no reveal control, since a real reveal
      now only happens on the underlying page. Confirmed live on
      dev.rwnd.tv.

- [x] **Make each Calendar feeds row collapsible, collapsed by default** (2026-09-16 added, done 2026-09-20)

      `FeedRow` (`CalendarFeedsPanel.tsx`) always rendered its full body —
      URL, copy/subscribe/regenerate/delete controls, last-synced text, and
      the settings form — for all three rows whenever a feed existed. Each
      row is now its own `<details>`/`<summary>` (title/description as the
      always-visible summary, everything else collapsed), collapsed by
      default via three new `usePanelOpen` keys
      (`panelCalendarFeedRow{History,Shows,Movies}`), matching the outer
      panel's own already-collapsed default. Deliberately not built on the
      shared `CollapsiblePanel` component — its own doc comment already
      flagged that a row's shape (a real heading, a description, *and*
      right-hand action buttons) doesn't fit that component's single-line
      `title` slot, so this reuses the same `<details>` + `ChevronDownIcon`
      pattern inline instead. Confirmed live on dev.rwnd.tv.

- [x] **Rewrite the landing page's "Honestly:" callout, not just its "young" wording** (2026-09-17 10:36 added, expanded in scope 2026-09-17, done 2026-09-20)

      Replaced "Honestly: this is a young, single-maintainer project, so
      expect the occasional rough edge, and please file an issue when you
      hit one" with "Worth knowing: this is a single-maintainer project, so
      expect the occasional rough edge, and please file an issue when you
      hit one" in both `en-US`/`en-GB` `common.json` — drops "young" (read
      as describing the maintainer, not the project, which isn't accurate)
      and the apologetic "Honestly:" framing, while keeping the same
      honest disclosure. Chosen from three drafted options James picked
      between.

      A follow-up round of review caught that the callout's existing
      `text-[13px]` sizing (present before this change, not introduced by
      it) read as small print for a statement no longer meant to be
      downplayed — bumped to `text-[14.5px]`, matching this page's other
      body copy (e.g. the Features section's paragraph text). Confirmed
      live on dev.rwnd.tv.

- [x] **Drop the landing page's Kodi mention** (2026-09-17 added, done 2026-09-20)

      The FAQ's "Jellyfin, Emby, Tautulli or Kodi?" entry named Kodi as a
      planned-but-not-yet-built source; James increasingly unsure it'll
      actually get built, so the public FAQ no longer names it. Reworded
      to "Jellyfin, Emby or Tautulli?" with the answer's Kodi sentence
      dropped entirely (in both `en-US`/`en-GB` `common.json`) — this is
      about the landing copy only, the "Kodi webhook ingestion" TODO item
      itself stays open. Checked the rest of the landing page for other
      Kodi mentions; found none outside this one FAQ entry (a few remain
      in source comments/docs elsewhere, out of scope for this item).
      Confirmed live on dev.rwnd.tv.

- [x] **Retitle and re-pick the landing page's "What works today" section** (2026-09-17 added, done 2026-09-20)

      "What works today" (with its "nothing below is a plan" subtitle,
      written to answer an earlier not-yet-proven-real doubt the project's
      since moved past) retitled to "Features", with a plainer subtitle
      ("What rwnd.tv does today, running live on this instance"). The
      seven featured cards also re-picked, not just the heading: dropped
      Poster galleries and Your data stays yours (CSV export) — the two
      closest to generic tracking-app table stakes — in favor of two
      differentiators not previously featured: automatic scheduled backups
      with admin-editable tiered retention, and the admin panel (user
      management, roles, bulk actions). Final lineup, in order: Search and
      log, media-server webhooks (Plex/Jellyfin/Emby/Tautulli), Trakt
      import, watchlists and ratings, calendar (in-app + webcal feeds),
      backups, admin. Chosen from three candidate lineups presented (keep-
      as-is; backups+security; backups+admin — the last one picked).
      Confirmed live on dev.rwnd.tv.

- [x] **Explore text size/wrapping and grid sizing on the calendar's Month
      view** (2026-09-06 13:36 added, done 2026-09-09)      `CalendarMonthGrid.tsx`'s per-day entries were a fixed 10px, single
      line, `truncate`-clipped, inside a flat `h-28` cell with
      `MAX_CELL_ENTRIES` capped at 3 before spilling into a "+N more"
      control. Explored live on dev.rwnd.tv rather than decided up front,
      as this item asked for.

      Landed in two steps. First a general size bump: weekday headers and
      day numbers 12px -> 14px, cell entries and the overflow control 10px
      -> 12px. That looked wrong, and James caught why — the two-step gap
      had always been there (12 vs 10) but only became visible once both
      sides were in legible ranges. Unified everything to `text-sm` (14px),
      which forced `h-28` -> `h-32` since three entries plus "+N more" no
      longer fit.

      Then dynamic row heights: `MAX_CELL_ENTRIES` and the "+N more"
      control removed entirely, so every event for a day renders. Needed no
      layout change beyond that, because a table cell's specified height is
      already a minimum in CSS, so `h-32` became a floor rather than a fixed
      height and busy rows grow on their own. Two consequences accepted
      deliberately: row heights now vary with the busiest day in that week,
      and total page height shifts between months, which the component's
      original doc comment had specifically avoided with its fixed 6x7 grid.

      The wrapping half of this item was left undone: entries still
      `truncate` on one line rather than wrapping. Not re-logged as its own
      item — at 14px in a grown cell the clipping is much less pronounced,
      and the phone-width pass (still open in TODO.md) is where narrow
      viewports get looked at properly.

- [x] **Move admin-only Settings panels (Instance settings, Invites) onto the
      Admin page** (2026-09-10 added, done 2026-09-11)

      `InstanceSettingsPanel.tsx` and `InvitesPanel.tsx` moved from the
      Settings page to `/admin` (`components/settings/` ->
      `components/admin/`), closing a gap `AdminPage.tsx`'s own doc comment
      had flagged since M4: these two admin-only panels stayed on Settings
      "for now" while `/admin` existed as a separate, route-guarded
      (`AdminRoute.tsx`) admin surface. Neither panel gained a role check of
      its own in the move — both already relied entirely on their page's
      gate (Settings' `{isAdmin && ...}`, now `/admin`'s route guard), same
      as `UsersPanel.tsx`/`DatabaseBackupsPanel.tsx` already did.

      i18n keys `settings.instance.*`/`settings.invites.*` renamed to
      `admin.instance.*`/`admin.invites.*` (nested sub-objects, matching the
      existing `admin.databaseBackups.*` precedent) in both en-GB and en-US;
      the one wording difference (`environmentLabel`: "labelled" vs.
      "labeled") preserved per locale. Collapsible-panel cookies renamed
      `panelSettingsInstance`/`panelSettingsInvites` ->
      `panelAdminInstance`/`panelAdminInvites` — the stale old cookies are
      simply never read again, no migration needed for session-scoped UI
      state.

      New panel order on `/admin`, top to bottom: Users, Invites, Instance
      settings, Database backups, chosen by expected frequency of use (see
      the "Sensible defaults" entry below for the Users/Database backups
      default-open swap that came with it).

      Invites' gating behaviour changed as part of the move, not just its
      location: it used to hide its whole card unless registration mode was
      already invite-only. Once it sits on the same page as the control
      that sets that mode (Instance settings), hiding it below its own
      on-switch stopped making sense. It now always renders, and explains
      inline why it's inactive when registration isn't invite-only
      (`admin.invites.notInviteOnly`), the same "stay visible and explain"
      convention `DatabaseBackupsPanel.tsx` already used for its own
      unconfigured state. The invites-list query still stays disabled
      outside invite-only mode, so nothing extra gets fetched.

- [x] **Two small UI findings from the M5 milestone review: `EpisodeCard`'s bare watch-toggle icon, and `CalendarEventTile`'s lost synopsis tooltip** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      `EpisodeCard.tsx`'s watch-toggle button rendered as a bare unlabeled
      circle for an aired-but-unwatched episode with no play logged, since
      its inner expression (`episode.watched && <CheckIcon />`) evaluated
      to `false` rather than falling back to any icon. Fixed by rendering
      `<CheckIcon />` unconditionally in that branch.\
      Separately, deleting `CalendarEventTile.tsx` (replaced by
      `CalendarEventRow.tsx` for the mobile pass's day-sheet reuse) had
      dropped the spoiler-guarded synopsis `title` tooltip with no
      replacement. `CalendarEventRow.tsx` now carries the same
      spoiler-guarded `title` attribute the deleted tile had. Both fixed
      in commit `5b1f64f` ("Fix two small UI findings from the M5
      milestone review").

- [x] **Adopt a shared collapsible shell in the filter-panel components instead of a hand-rolled `<details>`, and generalize the structurally-identical boolean/keyed panels** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      All the filter panels in `components/library/` and
      `components/admin/` hand-rolled an identical `<details><summary>`
      collapsible shell byte-for-byte, even though `CollapsiblePanel.tsx`
      (see the "Six reuse/simplification cleanups" entry above) was built
      for exactly this. `DroppedFilterPanel`, `MfaFilterPanel`, and
      `VerifiedFilterPanel` were also structurally identical aside from a
      type name, and `StatusFilterPanel`/`RoleFilterPanel` likewise.\
      Fixed in commit `d2bbbcb` ("Consolidate the 'Filters…' panel's shell
      and its duplicated boolean/keyed panels"): a new
      `components/library/FilterSection.tsx` became the shared shell for
      all 12 filter panels, and two new generic components replaced the
      structurally-identical ones - `components/ui/BooleanFilterPanel.tsx`
      (replacing `DroppedFilterPanel`/`MfaFilterPanel`/
      `VerifiedFilterPanel`) and `components/ui/KeyedFilterPanel.tsx`
      (replacing `StatusFilterPanel`/`RoleFilterPanel`, keyed by an
      arbitrary string set, e.g. `keys={availableStatuses}`).

- [x] **`UserBulkActions.tsx` duplicates the same mutation/ternary shape 5 times** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      Five near-identical `useMutation` blocks (delete/promote/demote/
      revoke/reset-password) differed only in the API call and an
      action-name string, and the same delete/promote/demote three-way
      ternary chain was repeated four separate times (mutation selection,
      dialog title, body, confirm-button label). Fixed in commit
      `12828a5` ("Consolidate UserBulkActions' four action-shaped ternary
      chains into a config table"): a `Record<BulkActionKind, entry>`
      config table now drives all four, so a new bulk action needs one new
      table entry rather than four separately-updated chains.

- [x] **Fold the five other `PlusIcon` copies into the shared one** (2026-09-21 added, count corrected 2026-09-22, done 2026-09-22; M6)

      `EpisodeCard.tsx`, `EpisodeDetailPage.tsx`, `MovieDetailPage.tsx`,
      `SeasonDetailPage.tsx`, and `ShowDetailPage.tsx` each had their own
      copy alongside the shared one in `components/icons.tsx`
      (`strokeWidth={2.5}`, no `strokeLinejoin`), which is why the fold had
      been deferred - the five local copies used `strokeWidth={3}` with
      `strokeLinejoin="round"`, so replacing them with the shared icon
      as-is would have been a visual change to five live action buttons,
      not a pure dedup.

      Turned out the shared `PlusIcon` already spreads `{...props}` after
      its own default `strokeWidth`, so a caller-side `strokeWidth={3}`
      override already reproduces the exact original weight with no
      wrapper-contract change needed - `strokeLinejoin` was a red herring:
      the path (`M12 5v14M5 12h14`) is two disconnected straight strokes
      with no shared vertex, so that attribute was never visually doing
      anything on this glyph in the first place. All five call sites now
      import the shared `PlusIcon` and pass `strokeWidth={3}`, and the
      five local function definitions are gone. No dedicated tests exist
      for any of these five components; verified pixel-identical live on
      dev.rwnd.tv instead. `SeasonDetailPage.tsx`'s `MinusIcon` question
      from the original TODO was already resolved when it was first
      logged - confirmed no `MinusIcon` duplicate exists anywhere.

## TV Shows / Movies gallery follow-ups

- [x] **Gallery nav overflow on narrow viewports** (2026-08-19 15:25)\
      Adding TV Shows/Movies brought the header nav to 7 items, wrapping
      on narrow viewports. Done (2026-08-20): replaced the horizontal nav
      entirely with a collapsible sidebar (`Sidebar.tsx`) under a
      full-width top bar — no wrapping regardless of item count.

- [x] **Status filter section on the Shows gallery** (2026-08-21 01:15)\
      A new filter section for `shows.status` (TMDB's raw string —
      "Returning Series", "Ended", "Canceled", etc., see
      `apps/api/src/metadata/refresh.ts`), same shape as the existing
      Genre/Released/Watched sections in `WatchedYearFilterPanel.tsx` /
      `ReleaseYearFilterPanel.tsx` / `GenreFilterPanel.tsx`. Done
      (2026-08-21): added `status` to `libraryShowSchema`/`GET
/library/shows`, `filterByStatus`/`collectStatuses` in
      `library-filter.ts`, and `StatusFilterPanel.tsx` (mirrors
      `GenreFilterPanel.tsx`'s include/exclude icon-button UI, applied to
      a single-valued field instead of an array). TMDB doesn't localize
      `status`, so it's translated client-side via
      `shows.filtersPanel.statusValues.*` (en-GB/fr-FR), with a raw-string
      fallback for any status value not yet in that map.

- [x] **Three-state "Unknown" toggle in the Watched filter section** (2026-08-21 01:20)\
      `WatchedYearFilterPanel.tsx`'s "Unknown" checkbox is binary today
      (include/exclude unknown-dated shows alongside the After/Before
      range). Want a third state — _only_ unknown-dated shows, hiding
      everything else regardless of the range — using the same
      plus/minus include/exclude button UI as `GenreFilterPanel.tsx`
      rather than a plain checkbox. Semantics differ slightly from
      genre's per-item include/exclude (this is one boolean condition,
      not a set of named items): neutral = show both known (in-range)
      and unknown (today's default), exclude = hide unknown entirely
      (today's unchecked state), include = show _only_ unknown, ignoring
      the range sliders. Done (2026-08-21): `UnknownWatchedMode` (`'neutral'
| 'exclude' | 'include'`) replaces the old boolean in
      `filterByWatchedYear`/`WatchedYearFilterPanel.tsx`, backed by
      `useSortCookie` (already generic over any fixed string union, so no
      new hook needed) under a new cookie name
      (`rwnd_shows_watched_unknown_mode`) rather than repurposing the old
      boolean one. `useBooleanCookie` had no other callers once this
      switched, so it was deleted rather than left unused.

- [x] **TMDB rating on the per-show page, plus a rating filter + sort** (2026-08-21 01:15)\
      Show the TMDB rating on `ShowDetailPage.tsx` (not cached in `shows`
      yet — needs a new column, populated the same way `status`/`genres`
      are via `resolveShow()`/the metadata refresher). Then a rating
      filter section on the Shows gallery (range slider, same pattern as
      Released/Watched) and a couple of new sort options
      ("Rating (Descending)"/"(Ascending)"). Done (2026-08-21): new
      `shows.vote_average` column (migration `0005_busy_havok.sql`),
      `ProviderShow.voteAverage` (TMDB's `vote_average`, treated as null
      when `vote_count` is 0 rather than showing a bogus 0/10), wired
      through `resolveShow()` and the metadata refresher (with its own
      "never populated" backfill clause, same reasoning as the `genres`
      one). `RatingFilterPanel.tsx` (Min/Max range sliders, 0.1 step,
      one-decimal display) plus `ratingRange`/`filterByRating`/
      `ratingComparatorAsc`/`ratingComparatorDesc` in `library-filter.ts`.
      Shown on `ShowDetailPage.tsx`'s header line, originally as a plain
      "★ 8.3". Swapped the star for TMDB's own logo per James's request
      (2026-08-21, matching the source-attributed rating chip style Trakt
      uses for IMDb/RT/Metacritic) — linked directly from TMDB's CDN
      (`themoviedb.org/assets/2/v4/logos/v2/blue_short-...svg`, the same
      "short" mark README.md already uses for the required attribution
      footer) rather than a bundled/cropped copy, since TMDB's attribution
      terms require their logo used unmodified. Their brand page
      (`themoviedb.org/about/logos-attribution`) doesn't offer a bare
      icon-only mark, only full wordmark/lockup variants — the compact
      "short" one was the closest fit to an inline badge. Then made that
      logo a link to the show's own TMDB page (James, 2026-08-21) —
      `/library/shows/{slug}` now also looks up the show's `tmdb` row in
      `external_ids` and returns it as `tmdbId`
      (`showDetailSchema`/`libraryShowSchema`), linking to
      `themoviedb.org/tv/{tmdbId}` when present.

- [x] **TV Show Season pages** (James, 2026-08-21)\
      Season cards on `ShowDetailPage.tsx` were plain, non-clickable —
      James wanted a season detail page styled after Plex's own season
      view (screenshot shared): a header (poster, title, progress) above a
      grid of episode thumbnail cards, each with a still image and a
      checkmark toggle to mark watched/unwatched directly from the grid.
      New `GET /library/shows/{slug}/seasons/{seasonNumber}` fetches the
      episode list live from the provider every request (unlike the show
      itself, there's no local table of every episode — only ones actually
      logged, via `resolveEpisode`) and merges in the current user's watch
      status; widened `ProviderEpisode`/TMDB's `getSeason()`/`getEpisode()`
      to also carry `overview`/`stillPath`, fetched for free on the same
      call but not kept before. New `SeasonDetailPage.tsx`
      (`/shows/{slug}/season/{seasonNumber}`) reuses `PosterGrid` with
      `aspect-video` stills instead of posters; each episode is its own
      component so it owns its own watched-toggle mutation independently
      (same shape `SearchResultCard.tsx` already uses). Marking watched
      reuses `POST /plays` unchanged (no new endpoint); unwatching is a new
      `DELETE .../episodes/{episodeNumber}/plays` that clears **every**
      logged play for that episode, not just the latest — matches Plex's
      own boolean watched/unwatched toggle (what's being mirrored here)
      rather than a "which of N rewatches" picker; the rewatch count still
      shows next to the toggle so it isn't silently lost.\
      Caught a real, pre-existing bug while testing 404s in the browser
      (not just the mocked test suite): both this new page and the
      existing `ShowDetailPage.tsx` rendered completely blank — no
      spinner, no error message — for a show/season that doesn't exist.
      Root cause: `query-client.ts`'s global retry policy only bailed out
      on 401/403, so a 404 got retried twice before settling; something in
      that retry-then-settle sequence left the query in a state where
      `isLoading`, `error`, and `data` were all falsy at once, so neither
      branch of the loading/error/content chain matched and the component
      fell through to `return null`. Fixed at the source rather than
      patched around: the retry predicate now bails out on any 4xx (not
      just 401/403), since a client error is never worth retrying anyway.
      Verified by reproducing the blank page live on dev.rwnd.tv first,
      then confirming both pages show their proper "not found" message
      once the retry fix was in.

- [x] **Follow-up same day: bigger episode tiles, season blurb** (James, 2026-08-21)\
      `PosterGrid.tsx` gained an optional `minTileWidth` prop (default
      `10rem`, unchanged everywhere else) so the season page's episode
      grid could pass a wider `16rem` without affecting the poster grids
      that share the component. The season's own TMDB synopsis is shown
      too — `MetadataProvider.getSeason()` already fetches the season
      response that carries it, just discarded before; now returns
      `{ overview, episodes }` instead of a bare episode array (the one
      other caller, the Trakt importer's `import/match.ts`, only needed a
      one-line destructure to adapt).

- [x] **Watch-date dialog for marking an episode watched** (James, 2026-08-21)\
      The season page's checkmark toggle always logged "now" — James
      wanted a choice: "Now watching" (now + episode runtime), "Just
      finished" (now), "Release date", "Other date" (calendar + clock +
      a synced free-text field in the user's locale format), or "Unknown"
      (the same 1900-01-01 sentinel already used everywhere else for "I
      don't remember when" — see `HistoryPage.tsx`). No backend change at
      all — `POST /plays`'s `watchedAt` was already an arbitrary optional
      ISO datetime. Built two new reusable primitives rather than pulling
      in a dependency (none existed for either): `components/ui/Dialog.tsx`
      wraps the native `<dialog>` element (`showModal()`/`close()` give
      focus-trapping, Escape-to-close, and backdrop rendering for free —
      had to explicitly re-center it with Tailwind positioning classes
      though, since Tailwind's preflight resets the `margin: 0` the UA
      stylesheet relies on for centering, discovered live on dev.rwnd.tv,
      not in review), and `lib/date.ts` (`formatDateTimeInput`/
      `parseDateTimeInput`, built on `Intl.DateTimeFormat`'s own
      `formatToParts` rather than hardcoding field order, so the free-text
      field parses whatever separators the user types). Verified live:
      logging a custom "Other date" through the dialog in the browser
      round-tripped correctly through local-time entry → UTC storage →
      back out again (typed `17/04/2011, 09:30` in BST, landed in Postgres
      as `2011-04-17 08:30:00+00` — correct, BST is UTC+1).
      `WatchDateDialog.tsx` takes plain episode fields rather than a
      `SeasonEpisode`, so it's reusable for `SearchResultCard.tsx`'s manual
      log-watch flow later — not wired there yet, only asked about for the
      season page this time.

- [x] **Follow-up same day: dialog radios showed no selected state** (James, 2026-08-21)\
      James caught this live: none of the five options ever appeared
      selected, and clicking one didn't visibly move the selection either.
      Root cause: `WatchDateDialog.tsx` renders once per episode card, and
      every card stays mounted (just visually hidden) even when its own
      dialog is closed — all ~24 instances on a season page were giving
      their radios the same literal `name="watchedAtMode"`. Native radios
      are grouped by `name` across the _whole document_, not scoped to
      wherever they're rendered, so every hidden episode's radios were
      silently fighting the visible dialog's radios over one page-wide
      group. Fixed with `useId()` to scope each dialog's group to itself.
      Verified by reopening the dialog on dev.rwnd.tv and confirming a
      clicked option now stays visibly selected.

- [x] **Second follow-up same day: always-visible date/time preview, reordered options** (James, 2026-08-21)\
      Two requests: the date/time text field should stay visible above
      Cancel/Log watch for every mode, not just "Other date" — read-only
      for the other four — and "Unknown" should sit above "Other date" in
      the list. The read-only field now previews exactly what each mode
      would log if confirmed right now (computed once when that mode is
      selected, not a live-ticking clock, so "Now watching"/"Just
      finished" don't drift while the dialog just sits open); "Unknown"
      shows the localized word itself rather than the fabricated
      1900-01-01 date, since displaying that as if it were a real
      timestamp would be misleading. `otherDate`/`otherText` state was
      renamed `previewDate`/`previewText` to reflect that it now backs
      every mode's preview, not just "Other date"'s editable value — and
      `handleConfirm` collapsed to two branches (`unknown` → the sentinel,
      everything else → `previewDate.toISOString()`) now that the other
      three computed modes feed the same state instead of being
      recalculated separately at confirm time.

- [x] **Third follow-up same day: reordered options, hid the obvious field labels** (James, 2026-08-21)\
      "Just finished" moved above "Now watching" (stays the default
      selection — it already was). Confirmed with James that TMDB doesn't
      expose an air _time_, only an air date, so "Release date" staying
      midnight-UTC-only is correct, not a gap to fill. The three Date/
      Time/Date-and-time field labels were removed from view — James found
      them self-explanatory — via `Field.tsx`'s existing `hideLabel` prop
      (already built for exactly this: keeps the label in the
      accessibility tree for screen readers, just hides it visually),
      rather than dropping the labels from the markup entirely.

- [x] **Fourth follow-up same day: bound "Other date" to a sane range** (James, 2026-08-21)\
      Nothing stopped "Other date" from logging a watch before the episode
      aired or in the future. New `clampDate(date, min, max)` in
      `lib/date.ts` — `min` is the episode's air date (`null`, i.e.
      unbounded, when it isn't known), `max` is "now" plus the episode's
      runtime (the same value "Now watching" computes), both recomputed
      fresh on every render rather than cached in state so `max` doesn't
      go stale while the dialog sits open. Applied at every point a value
      can enter `previewDate`: the calendar/clock inputs (which also get
      `min`/`max` HTML attributes so the native date picker greys out
      invalid days), a successful free-text parse, and defensively again
      at confirm. The free-text field itself is deliberately **not**
      overwritten when a typed value gets clamped — same "never fights the
      user mid-keystroke" reasoning as the existing parse-failure
      handling, so what's on screen always matches what was typed even
      though the value actually submitted is the clamped one. Verified on
      dev.rwnd.tv against real Postgres rows: typing a 2005 date for an
      episode that aired in 2010 landed as the exact air-date timestamp;
      typing a 2030 date landed as the exact "now" timestamp.

- [x] **Fifth follow-up same day: confirm before clearing an episode's watch history** (James, 2026-08-21)\
      Clicking the checkmark on an already-watched episode un-watches it
      immediately — and since that clears _every_ logged play for the
      episode at once (see the original Season pages entry above), a
      misclick on a rewatched episode silently lost real history with no
      way back. New `UnwatchConfirmDialog.tsx`, reusing the `Dialog`
      primitive, gates it behind a confirmation: "Are you sure you want to
      remove this watch?" plus the one date/time when there's a single
      play, "...remove all these watches?" plus one line per date
      (newest first) when there's more than one — exact copy and layout
      James specified. Needed a new backend endpoint,
      `GET .../episodes/{episodeNumber}/plays`, since the season list
      response only ever carried `watchedCount`/`lastWatchedAt`, not every
      individual timestamp; fetched lazily (`enabled: unwatchConfirmOpen`
      in the frontend query) only while the dialog is actually open, since
      most episodes have at most one play and listing every episode's full
      watch history on every season page load would be wasted work. The
      dialog's title/button copy ("Remove" vs "Remove all watches")
      switches on `episode.watchedCount` alone, already known instantly
      from the season data — only the date list itself waits on the
      fetch, with a spinner in the meantime. Verified live on dev.rwnd.tv:
      seeded three plays on one episode directly in Postgres, confirmed
      the dialog listed all three dates correctly, and confirmed "Remove
      all watches" cleared all three (episode back to unwatched, not just
      down to two).

- [x] **Sixth follow-up same day: unwatch dialog title could disagree with its own date list** (James, 2026-08-21)\
      James caught the confirmation title showing "remove this watch"
      (singular) while the dialog's own list below it showed three dates.
      Root cause: the title's singular/plural decision used
      `episode.watchedCount` from the season list's cached query, while
      the date list itself came from a separate live fetch
      (`api.library.episodeWatches`) — the two could disagree whenever the
      cached count hadn't caught up with reality yet. Fixed by having the
      title trust the live-fetched list's actual length once it's loaded,
      falling back to the (possibly stale) cached count only for the
      instant it takes that fetch to resolve — `UnwatchConfirmDialog`'s
      prop renamed `watchedCount` → `watchedCountHint` to make that
      "best-effort guess, not the source of truth" role explicit.

- [x] **"Clear database" panel on Settings** (James, 2026-08-21)\
      A new "Database" card on the Settings page — checkboxes for Watch
      history/Ratings/Watchlists/Dropped shows, a red "Clear database"
      button, and a confirmation dialog listing exactly the categories
      checked before anything is deleted. Scoped to the current user's
      own data only, not an instance-wide admin action: every one of the
      four tables (`plays`/`ratings`/`watchlist_items`/`dropped_shows`)
      already has its own `user_id` column, so `POST /account/clear-data`
      (new `apps/api/src/routes/account.ts`, deliberately separate from
      `auth.ts`'s identity/session routes and `settings.ts`'s
      instance-admin-only ones) just needs `requireAuth`, not
      `requireAdmin` — same tier as the existing Profile/API-tokens
      panels, unlike the admin-gated Instance settings panel below it.
      Wrapped in a single `db.transaction()` so a multi-category clear
      can't partially apply. Confirmation dialog reuses the `Dialog`
      primitive and `UnwatchConfirmDialog.tsx`'s exact shape (title, a
      list of only what's actually being removed, Cancel/destructive
      footer). Verified for real on dev.rwnd.tv rather than just in
      review, given how irreversible this is — checked with James first,
      then cleared just "Dropped shows" (cheapest to re-import
      afterward): confirmed `dropped_shows` went to 0 rows in Postgres
      and a previously-dropped show's page correctly flipped back to
      showing "Drop" instead of "Dropped"/"Undrop".

- [x] **Seventh follow-up same day: item counts next to Database checkboxes** (James, 2026-08-21)\
      Each checkbox in the new Database panel now shows its category's row
      count, e.g. "Watch history (10878)". New `GET /account/data-counts`
      (same `apps/api/src/routes/account.ts`, `requireAuth`-only like
      `clear-data`) runs a `count(*)` per table via the established
      `sql<number>\`count(*)\`.mapWith(Number)`pattern from`library.ts`.
`droppedShows`'s count matches exactly what a clear would delete —
every row ever touched by a manual toggle or Trakt import, not just
currently-dropped shows, since a row can have both
`traktDropped`/`manualDropped` null after reconciliation and still
      exist. Counts also appear in the confirmation dialog's list, next to
      each checked category. Verified live on dev.rwnd.tv against James's
      real dev-account data (Watch history 10878, Ratings 0, Watchlists 1,
      Dropped shows 0) and confirmed the dialog shows the matching count
      when a category is checked — cancelled rather than confirming, since
      no fresh go-ahead was given for another real deletion this round.

- [x] **Per-user database backup/restore** (James, 2026-08-21)\
      A "Backups" section added to the Database panel — a "Backup database"
      button prompting for a description, a list of backups with
      date/description/counts, and Restore/Delete per backup. Per-user
      scope only (watch history/ratings/watchlist/dropped shows), same as
      Clear database beside it. Design settled through several rounds of
      back-and-forth: backups are files, not table rows, so a copy can
      leave the server; entries are identified by TMDB id (plus
      season/episode number) rather than rwnd.tv's own row UUIDs, since
      those only exist on the database that generated them; the file
      carries its own show/movie/season/episode metadata alongside, so
      restoring onto a database that's lost that metadata (a rebuilt
      server, or a user who never imported from Trakt) still works —
      `resolveShow()`/`resolveEpisode()` (`apps/api/src/lib/media.ts`)
      already only hit TMDB on an `external_ids` miss, so restore reuses
      that same "create from what's given" path instead of ever calling
      the provider. New `apps/api/src/backup/{build,restore,paths}.ts` +
      thin HTTP layer in `routes/backups.ts` (`GET/POST /backups`,
      `POST /backups/{id}/restore`, `DELETE /backups/{id}`, all
      `requireAuth`); restore runs in one `db.transaction()`, wiping and
      rewriting the four tables with no merge, matching Clear database's
      own semantics exactly. Gated behind a new optional `BACKUP_DIR` env
      var (`instanceSettingsSchema.backupsConfigured`, same pattern as
      `traktConfigured`) — commented out by default in `docker-compose.yml`
      so existing deployments are unaffected until a self-hoster opts in
      (see `docs/self-hosting.md`'s expanded Backups section). 5 new tests
      in `apps/api/src/test/backups.test.ts` (round-trip through clear,
      restore after deleting the metadata rows entirely, path-traversal
      rejection on `{id}`, cross-user isolation) — full 69-test suite run
      locally against a throwaway Postgres (matching CI's setup, kept
      strictly separate from James's real dev database) before deploying.
      Also fixed `resetDb`'s `TABLES` list in `test/helpers.ts`, missing
      `dropped_shows` (harmless in practice — cascades via `shows` — but
      now explicit). Deployed to dev.rwnd.tv: added `BACKUP_DIR` +
      a bind-mounted `./rwnd-tv-dev/backups` volume to the server's
      `rwnd-tv-dev` service (backed up `docker-compose.yaml` first,
      `docker compose config --quiet` validated, host directory chowned
      to the container's `rwnd` uid/gid via a throwaway root container
      since the SSH user has no passwordless sudo). Verified for real:
      backed up James's actual dev account (10,878 plays, 562 movies, 477
      shows, ~3.1 MB, 0 skipped), confirmed the file's structure and
      on-disk size, then ran one real restore — Postgres row counts
      identical before/after, a show's page (A Certain Magical Index)
      still showed all 74/74 episodes and the correct per-season progress
      afterward — and confirmed Delete removes the file from disk.

- [x] **Follow-up: human-readable backup directory names** (James, 2026-08-21)\
      Backup files were being written under `${BACKUP_DIR}/<userId>/`, a
      raw UUID with no way to tell whose backups you're looking at from
      the filesystem. James asked to use "the username" instead, noting
      it's unique by definition — there's no separate username field
      (`packages/db/src/schema.ts`'s `users` table has only `email`,
      unique, and `displayName`, not unique and user-editable), so
      `email` is the identifier that actually fits: unique, and — checked
      before relying on it — not editable anywhere in the app today
      (`updateProfileRequestSchema` only covers displayName/locale/
      timezone/theme). New `sanitizeEmailForPath()` in
      `apps/api/src/backup/paths.ts` percent-escapes anything outside
      `[A-Za-z0-9@._+-]`, so an ordinary email passes through unchanged
      as the directory name, but stays injective (no two emails can ever
      collide on the same escaped path, preserving the per-user isolation
      guarantee) against the one real edge case: Zod's `.email()` doesn't
      rule out RFC 5322's unquoted local-part allowing a literal `/`.
      `backupUserDir`/`backupFilePath` and all four routes in
      `routes/backups.ts` switched from `user.id` to `user.email` for
      path purposes only — `userId` is unchanged everywhere it's used to
      scope an actual database row. Full 69-test suite re-run against a
      throwaway Postgres to confirm cross-user isolation still holds.
      Redeployed to dev.rwnd.tv; found two backups already sitting under
      the old UUID directory that James had apparently made independently
      while trying out the feature ("Test", "Test 2") — migrated them
      into the new `james.bulman@rwnd.tv` directory (`chown`ed back to
      the container's uid/gid) rather than discarding them, confirmed
      both still list correctly in the panel afterward.

- [x] **Follow-up: backup filenames include the description** (James, 2026-08-21)\
      Individual backup files were named just `<timestamp>-<hex>.json` —
      unique, but unrecognisable in a directory listing. `slugify()`
      (`apps/api/src/lib/slug.ts`, previously only used for show URLs)
      exported and reused for an optional `--<slug>` suffix on the id,
      e.g. `20260821T204512Z-cfa968da--before-trakt-reimport.json`. The
      slug is capped at 50 characters and dropped entirely (no dangling
      `--`) when the description has nothing sluggable, e.g. all
      emoji/punctuation. `BACKUP_ID_RE`
      (`apps/api/src/backup/paths.ts`) and its duplicate,
      `backupIdSchema` (`packages/shared/src/schemas/backups.ts`), both
      widened to accept the suffix, still bounded to `[a-z0-9-]{1,50}` —
      the same strict-allow-list defence against a path-traversal-shaped
      `{id}` route param as before, just wider. Two new tests: the
      round-trip test now asserts the slug appears in the returned id;
      a new test confirms the no-sluggable-content fallback and that a
      200-character description truncates to ≤50. Fixed a real test-hygiene
      gap surfaced while re-running the suite: `apps/api/vitest.config.ts`'s
      shared `BACKUP_DIR` used to be safe to leave dirty between runs only
      because directories were keyed by a fresh random `userId` every
      time — now they're keyed by a handful of literal test emails
      (`owner@example.com` etc.), so a second run in the same session
      found 2 backups where a test expected 1. Fixed in
      `test/backups.test.ts`'s `beforeEach` by `rm -rf`-ing `BACKUP_DIR`
      itself alongside `resetDb()`, not by trying to track which emails
      happen to be in use. Verified twice in a row locally (confirming
      the collision is actually gone, not just not-hit-this-time) before
      redeploying. Live-tested on dev.rwnd.tv with a deliberately hostile
      description (`café/mötley crüe! 🎉` — accents, an emoji, and a
      literal `/`): the panel showed it unchanged, and the file landed as
      `...--filename-slug-check-caf-m-tley-cr-e.json` — no stray
      subdirectory, no crash.

- [x] **Single two-handle range slider for Watched/Rating/Released filters** (2026-08-21 23:00 added)\
      `WatchedYearFilterPanel.tsx`, `RatingFilterPanel.tsx`, and
      `ReleaseYearFilterPanel.tsx` each use two independent sliders
      (After/Before, Min/Max) that can currently be dragged past each
      other. Preferred fix: a single range slider with two handles.
      Fallback if that's not practical: keep two sliders, but instead of
      blocking a drag that would cross the other handle, push that other
      handle out of the way so After can never end up past Before (and
      vice versa) without a stuck-at-the-boundary interaction. Done
      (2026-08-22): built `DualRangeSlider.tsx`
      (`apps/web/src/components/ui/`), one shared component used by all
      three panels (also removing the identical clamp-logic duplication
      they had). Rather than fully custom pointer/keyboard handling, it
      overlaps two native `<input type="range">` elements on one visible
      track — CSS in `index.css` (`.dual-range-input`) hides each input's
      own track and sets `pointer-events: none` on everything but the
      thumb (`::-webkit-slider-thumb`/`::-moz-range-thumb`), so native
      keyboard/touch/screen-reader slider semantics keep working for both
      handles despite the shared track. `z-index` swaps between the two
      inputs based on which value is further from the midpoint, so
      whichever handle still has room to move stays grabbable when they
      meet or overlap. Trade-off: clicking empty track no longer jumps a
      handle there (neither input's track owns that click), only
      dragging/keyboard does. Verified live on `dev.rwnd.tv`: dragging
      each handle, the clamp/push-together behavior at the boundary, the
      z-index handoff when handles overlap, keyboard arrow-key control
      with a visible focus ring on the thumb, and that filtering itself
      still updates the gallery correctly.\
      One real bug caught by James in that live testing: on the Rating
      panel (`min={2.8}`, `step={0.1}`), dragging or arrow-keying the Max
      handle could never actually reach `9.5` — it snapped one step short
      at `9.4`, even though Reset correctly set it to `9.5`. Root cause is
      a floating-point quirk in native `<input type="range">`: the browser
      snaps values by stepping `step` from `min`, and `9.5 - 2.8` isn't an
      exact multiple of `0.1` in floating point, so its own snapping
      arithmetic clamped one step short of the true max instead of
      reaching it — reproducible with a bare native range input, nothing
      to do with the dual-handle overlay itself. Fixed by moving the two
      native inputs onto an integer index space (`min={0}`,
      `max={totalSteps}`, `step={1}`, `totalSteps = round((max-min)/step)`)
      with `toIndex`/`fromIndex` conversions at the boundary — integer
      stepping is always exact, so the true max/min are always reachable
      by drag or keyboard, not just by the initial/reset value.
      `aria-valuemin`/`aria-valuemax`/`aria-valuenow`/`aria-valuetext`
      overrides keep screen readers announcing the real value rather than
      its index. **Lesson: a non-zero, non-`step`-aligned `min` combined
      with a fractional `step` is enough to make native range inputs
      silently drop the last step — worth checking for on any future
      range slider whose domain doesn't start at a round number.**
      Re-verified live after the fix: dragging Max fully right now reaches
      `9.5` both by overshooting past the track edge and by landing
      exactly on it.

- [x] **Manual "refresh metadata" button** (2026-08-19 15:25, done 2026-08-23)\
      Done: a small icon-only button (circular-arrow icon, next to Drop)
      on `ShowDetailPage.tsx`, calling a new
      `POST /library/shows/{slug}/refresh`. Reuses
      `apps/api/src/metadata/refresh.ts`'s existing `refreshOneShow()`
      (exported for this, previously module-private) rather than writing
      a second fetch-and-upsert path — a manual refresh gets exactly the
      same result the background sweep would eventually give it, not a
      lesser/different one. Disabled (with an explanatory tooltip) when
      the show has no TMDB id, same condition the Watched/+ buttons
      already check; on success, invalidates the show-detail and gallery
      queries (a refresh can touch almost any cached field — title,
      poster, genres, season counts — so a real refetch is simpler than
      trying to patch in just what changed) and shows a brief
      "Refreshed." confirmation, since a refresh that finds nothing
      different would otherwise look like it silently did nothing.
      Verified live on dev.rwnd.tv: clicking it against a real show
      returned 204, the confirmation appeared, and the page's cached data
      re-fetched without errors in the server log.

- [x] **Title-sort article stripping** (2026-08-19 15:25, done 2026-09-01)\
      The gallery's title sort ("Sort by: Title") was a plain locale-aware
      string compare: "The Wire" sorted under T, not W. Considered a fully
      language-agnostic fix first (no such thing exists: which words count
      as articles is inherently per-language, and `Intl.Collator`/CLDR
      don't expose an "ignore leading article" option), so kept it
      English-only since en-GB/en-US are the only UI locales that ship
      today. `titleComparatorAsc`/`titleComparatorDesc`
      (`apps/web/src/lib/library-filter.ts`) now strip a leading
      "the"/"a"/"an" (case-insensitively, word-boundary so "Antz" isn't
      touched) before handing titles to the collator, gated on
      `locale.startsWith('en')`. Covered by new unit tests in
      `library-filter.test.ts`; extend with more per-language article
      tables if/when non-English locales ship.

- [x] **Sticky filter/sort bar on TV Shows, History, and a Watchlist's detail page** (2026-09-06 added, done 2026-09-20)

      `LibraryControls.tsx` (the shared "Filter by title" + Sort row, plus
      each page's own "Filters…" button where it has one) gained an opt-in
      `sticky` prop rather than always sticking - `top-16`/`z-10` to sit
      below `Layout.tsx`'s header, with a background and bottom border so
      the gallery grid doesn't show through while stuck. Wired onto
      `ShowsPage.tsx`, `HistoryPage.tsx`, and `WatchlistDetailPage.tsx`;
      left off `MoviesPage.tsx` at first since the original request only
      named TV Shows, then turned on there too once James confirmed he
      wanted Films included as well (done 2026-09-20 alongside the item
      below).

      Also extended, same day and same ask, to a fifth page the original
      TODO never covered: `CalendarPage.tsx`'s Agenda/Month view toggle
      plus its History/TV Shows/Films kind-filter buttons and month
      navigator (one page-local `sticky` div, not `LibraryControls.tsx` -
      Calendar doesn't use that shared component). Verified live on
      dev.rwnd.tv on all five pages (TV Shows, Films, History, Watchlist
      detail, Calendar's Agenda and Month views); confirmed Films' bar was
      genuinely opt-in by checking it still scrolled away before the
      follow-up ask turned it on.

## Mobile / responsive

- [x] **Sidebar bottom items hidden behind the mobile address bar** (2026-08-21)\
      James on Android Chrome: with the sidebar open, Import/Settings/Log
      out were cut off behind the browser's address bar, only becoming
      visible once the bar auto-hid on scroll. Root cause:
      `Sidebar.tsx`'s nav was sized with `h-[calc(100vh-4rem)]` — on mobile
      `100vh` is the _largest_ possible viewport (as if the bar were
      already hidden), so the nav always rendered taller than what was
      actually on screen while the bar was showing. Tried `dvh` (tracks the
      real visible viewport) first, but that recalculates continuously as
      the bar animates during a scroll gesture, causing the bottom items to
      visibly resize mid-scroll rather than settle once — a second live
      report from James of the icons "moving up" as a scroll starts, "down"
      once it stops. Tried `svh` (pinned to the smallest viewport) next —
      no mid-scroll movement, but _permanently_ short by the bar's height
      once it auto-hides, so the bottom items sit above a dead gap the rest
      of the time. James preferred `dvh`'s momentary jank during the
      animation over `svh`'s permanently-wrong resting state, so it's back
      to `dvh` — see `Sidebar.tsx`'s doc comment for the full tradeoff.
- [x] **Sidebar icon rail ate too much width on narrow phones** (2026-08-21)\
      With the sidebar "collapsed" (the desktop icon rail), a phone screen
      only had room for a single gallery column — `PosterGrid.tsx`'s
      `auto-fill` grid is meant to fit 2 there. James: below the point
      where an icon rail stops being worth the space, collapsed/expanded
      should mean entirely-hidden/fully-open instead. Below Tailwind's
      `sm` breakpoint (640px), collapsed now renders nothing at all
      (`hidden`, zero layout width) and expanded switches from an in-flow
      column to a `fixed` overlay spanning the same width, floating over
      the content rather than squeezing it. A `Sidebar` `onNavigate` prop
      (wired to Layout's `closeSidebarIfMobile`, which checks the same
      breakpoint via `matchMedia` at click time) closes that overlay after
      a nav link or the logout button is used, so it doesn't stay open
      over whatever page it just navigated to — desktop's expanded rail is
      unaffected and stays open across navigation same as always.
- [x] **Quality pass on the whole interface at phone width** (2026-09-06
      added, audit pass done 2026-09-20, all eight logged findings fixed
      2026-09-21)\
      The audit walked every distinct page template against dev.rwnd.tv at
      the narrowest viewport this environment's browser automation could
      reach (~501px, still narrow enough to trigger the app's only real
      breakpoint, `sm` at 640px) and logged eight findings as their own
      items, each fixed the same session this one closes - see the entries
      immediately below. Two (`WatchDateDialog`'s date/time row and
      `LandingPage.tsx`'s status-bar overflow) couldn't be live-verified
      below 501px in this environment and were fixed defensively from
      arithmetic instead, pending a real-phone spot check.
- [x] **Mobile sidebar overlay opened by default on a first phone visit**
      (2026-09-20 added, fixed 2026-09-21)\
      `Layout.tsx`'s `collapsed` initializer read the `sidebar-collapsed`
      cookie as `=== 'true'`, so an unset cookie (every new session, since
      it's a session cookie) fell back to `false` (expanded) unconditionally
      - meaning a first-time phone visitor always landed with the sidebar's
      `fixed z-30` overlay covering the page. Now falls back to a one-shot
      `window.matchMedia('(max-width: 639px)')` read instead of a hardcoded
      `false`, deliberately not reactive (a desktop window resized narrow
      shouldn't slam an already-open sidebar shut). Added a `window.
      matchMedia` stub to the shared web test setup (jsdom doesn't implement
      it), needed by this fix and by the Calendar/toolbar work below.
- [x] **Icon-only touch targets across filter/watchlist controls widened to
      ~44px** (2026-09-20 added, fixed 2026-09-21)\
      The plus/minus include/exclude control was copy-pasted across eight
      files (`GenreFilterPanel`, `StatusFilterPanel`, `MyRatingFilterPanel`,
      `WatchedYearFilterPanel`, `DroppedFilterPanel`, and the admin
      `RoleFilterPanel`/`MfaFilterPanel`/`VerifiedFilterPanel`), each a
      24x24px target 4px from its neighbour - deliberately, per each file's
      own "duplicated rather than shared" comment. Reversed that precedent: a
      new `components/ui/IconButton.tsx` (chrome-less icon button, a `p-2`
      visible box plus a transparent `after:-inset-1.5` hit-area expansion
      to ~44px) and `components/ui/IncludeExcludeToggle.tsx` (the shared
      plus/minus pair - non-generic, but structurally compatible with all
      eight panels' own mode types) replace all eight. `Button.tsx` also
      gained a `size="icon"` option, converting the eleven existing
      hand-rolled `className="px-2.5 py-2.5"` icon-only buttons on the four
      detail pages and `WatchlistButton.tsx` to the same treatment.
      `WatchlistDetailPage.tsx`'s poster-tile pin/remove buttons converted to
      `IconButton` directly (icons bumped 14px to 16px to match).
      `RatingPicker.tsx` deliberately left alone - its five contiguous
      2px-apart targets would only get worse from the same expansion.
      Correction to the original finding: 24x24px passes WCAG 2.5.8 (the AA
      minimum); 44px is 2.5.5 (AAA) plus Apple/Material guidance, not a
      conformance fix.
- [x] **Detail page action rows wrap instead of clipping at phone width**
      (2026-09-20 added, fixed 2026-09-21)\
      `ShowDetailPage.tsx`/`SeasonDetailPage.tsx`/`MovieDetailPage.tsx`/
      `EpisodeDetailPage.tsx`'s action rows (`flex gap-2`, no wrap) each
      gained `flex-wrap`. Alongside it, `DetailHeader.tsx`'s `breakpoint`
      prop (Show/Season switched to a row layout at `sm` 640px, Movie/
      Episode at `lg` 1024px - an inconsistency its own doc comment deferred
      to this pass) was resolved and removed: all four now stack until `lg`,
      since at `sm` Show's six-button row was squeezed into a narrower text
      column across the whole 640-1024px band, a range the mobile audit
      itself never reached.
- [x] **Compact Calendar Month grid below `sm`, with a tap-to-open day
      sheet** (2026-09-20 added, fixed 2026-09-21)\
      `CalendarMonthGrid.tsx` used to render the same `table-fixed`
      7-column grid at every width, truncating every event title to 2-4
      characters at phone width. A new `useMediaQuery` hook (`lib/
      use-media-query.ts`) switches the whole cell rendering in JS rather
      than via CSS (compact mode needs the cell to be one `<button>`, wide
      mode needs per-event `<Link>`s, and the two can't safely coexist in
      the DOM at once): below `sm`, a cell shows the day number plus one dot
      per distinct event kind present and the day's event count, and
      tapping it opens that day's events in the existing `Dialog`, reusing
      `CalendarAgenda`'s row (extracted to its own `CalendarEventRow.tsx`
      first). Confirmed the spoiler guard doesn't widen: the month cell's
      `kind === 'episode' && spoilerHidden` check and Agenda's bare
      `spoilerHidden` are equivalent today, since `watch`/`release` events
      are always `spoilerHidden: false` by construction.
      `calendar.moreCount_one`/`_other` (orphaned since the "+N more" cap
      was dropped) replaced with `calendar.dayEvents_one`/`_other` for the
      day button's accessible name.
- [x] **Admin Users list keeps MFA/verified badges on a phone** (2026-09-20
      added, fixed 2026-09-21)\
      Correction to the original finding: the role badge was never hidden
      (it sits inline after the display name); only the last-login
      timestamp, MFA badge and verified badge disappeared below `sm`, in a
      `hidden ... sm:flex` column. `UserRow.tsx` now also renders the MFA/
      verified badges (not the timestamp) on a third line under the email,
      `sm:hidden`, so an admin scanning for e.g. unverified accounts still
      can on a phone.
- [x] **Sticky toolbars no longer eat most of a phone screen** (2026-09-20
      added, fixed 2026-09-21)\
      `CalendarPage.tsx`'s Month-view toolbar wrapped to four rows at phone
      width: its kind-filter and month-navigator groups each used a
      non-wrapping `flex gap-2` internally, and the month label's fixed
      `w-40` (sized for "September 2026") was the biggest single
      contributor. Both inner groups gained `flex-wrap`, and the label now
      shrinks to `w-24` with an abbreviated month name
      (`Intl.DateTimeFormat`'s `month: 'short'`) below `sm`, via the same
      `useMediaQuery` hook the Calendar grid uses. `LibraryControls.tsx`'s
      search box (`min-w-48`) and sort select (`w-48`) always summed past a
      phone's usable width, forcing the select onto its own row on every
      page that uses it (Shows, Films, History, Watchlist detail); both now
      shrink below `sm` (`min-w-32`/`w-36`) and grow back at `sm` and up.
- [x] **`WatchDateDialog`'s date/time row and `LandingPage`'s status-bar
      overflow** (2026-09-20 added, fixed 2026-09-21)\
      Neither could be live-verified below this environment's ~501px
      browser-automation floor, so both fixed defensively from arithmetic,
      pending a real-phone check. `WatchDateDialog.tsx`'s "Other date" `flex
      gap-3` row (two native date/time inputs, unsized, inside a ~289px
      content box at a true 375px) gained `flex-wrap` and a `flex-1`/
      `min-w-32` floor on each field, so they share a row when there's room
      and stack otherwise. `LandingPage.tsx`'s status-bar text
      (`min-w-[320px] flex-1`, inside a ~283px content box) had its
      `min-w-[320px]` swapped for `basis-[320px]` so the row (already
      `flex-wrap`) can actually wrap instead of forcing horizontal scroll;
      while in the file, also un-conditioned the status columns' `px-7`
      padding to `lg:px-7` (only needed once the grid has columns to
      divide) and added `flex-wrap` to the footer's non-wrapping
      two-column link row.

## Per-user show state

- [x] **"Dropped" property on watched shows** (James, 2026-08-21)\
      Mirrors Trakt's own "Dropped" feature — a show partially watched but
      no longer being continued. New `dropped_shows` table (real FK to
      `shows.id`, not polymorphic like `ratings`/`watchlist_items` — Trakt's
      drop concept is shows-only). Two ways to set it, both shipped
      together: a manual Drop/Undrop button on `ShowDetailPage.tsx` (the
      first piece of per-user state settable directly in rwnd.tv — ratings
      and watchlist are still Trakt-import-only), and a 4th Trakt import
      phase (`GET /users/hidden/dropped`, same `history`/`ratings`/
      `watchlist` pipeline shape in `apps/api/src/import/trakt.ts`, reusing
      `matchTraktMediaItem` unchanged since a dropped item is structurally
      just a `type: 'show'` entry). Hidden from the Shows gallery by
      default (`DroppedFilterPanel.tsx`, a tri-state include/exclude/only
      toggle seeded at `'exclude'` rather than `WatchedYearFilterPanel`'s
      `'neutral'` default), with a small red "Dropped" badge on the gallery
      card and a "Dropped" fact + Drop/Undrop button on the show page
      (moved to sit right after the progress bar, per James, rather than
      above the overview).

- [x] **Follow-up same day: manual drop/undrop must survive a re-import** (James, 2026-08-21)\
      James anticipated running more Trakt imports and didn't want them
      silently reverting a manual drop/undrop — the import's original
      `onConflictDoUpdate` blindly overwrote any existing row with
      whatever Trakt currently said. Fixed by adding `dropped` (now a
      real boolean column, not inferred from row presence — an undrop
      updates it to false rather than deleting the row, so "this was
      undone on purpose" survives) and `source` (manual or trakt) to
      `dropped_shows`. The manual routes always set source to manual
      (upgrading a trakt-sourced row if needed); the import's upsert
      gained a Drizzle conditional-update clause on that column, so
      `ON CONFLICT ... DO UPDATE` only fires against rows still sourced
      from Trakt — a manually-touched row is left alone in either
      direction until changed again in rwnd.tv itself. Verified against
      James's real Trakt account on dev.rwnd.tv, not just the mocked
      test suite: seeded a trakt-sourced dropped row for Arcane,
      undropped it manually, ran a real dropped-only re-import (Trakt
      still lists Arcane as dropped) — the row stayed manually-undropped
      while the other 26 shows on the real dropped list still updated
      normally as trakt-sourced. Since none of this had shipped past dev
      yet, the original migration (uncommitted) was regenerated in place
      with the final `dropped_shows` shape rather than layered under a
      second migration — dev's actual table was manually dropped and
      recreated to match (James: fine to lose the dev-only test data for
      a clean start).

- [x] **Second follow-up same day: the manual override never let go** (James, 2026-08-21)\
      James: manually drop-then-undropping a show (or the reverse) didn't
      return it to Trakt's own state, it got permanently stuck as a manual
      override. Root cause: `source` was one flag shared by two different
      questions — "who touched this last" and "should this stay pinned" —
      so once `source` became `'manual'` nothing could ever set it back to
      `'trakt'` short of another Trakt re-import. Fixed by replacing
      `dropped`/`source` with two independently nullable pairs,
      `traktDropped`/`traktDroppedAt` and `manualDropped`/
      `manualDroppedAt` — `manualDropped` is `null` unless the user has an
      active disagreement with `traktDropped`'s current value, and it
      auto-clears back to `null` the moment it stops disagreeing, checked
      both on a manual toggle (`POST`/`DELETE /library/shows/{slug}/dropped`
      in `apps/api/src/routes/library.ts`) and on a Trakt re-import
      (`processDroppedItem` in `apps/api/src/import/trakt.ts`), both via a
      Postgres `CASE` clause referencing the row's other column rather than
      a value read back beforehand. Verified live on dev.rwnd.tv: seeded a
      trakt-dropped row directly in Postgres (no real Trakt account
      involved this time), then drove the real Drop/Undrop button —
      undrop set `manualDropped: false` (an active override, since Trakt
      still disagreed), and dropping it again cleared `manualDropped` back
      to `null` rather than pinning it to `true`. Caught and fixed two bugs
      along the way that only showed up against real Postgres, not the
      mocked unit tests: interpolating a raw `Date` into a `sql` template
      needs `.toISOString()` first (drizzle only converts `Date` → text
      automatically for typed `.values()`/`.set()`, not raw `sql` calls),
      and that string then needs an explicit `::timestamptz` cast inside a
      `CASE` expression, or Postgres refuses the column assignment with a
      type-mismatch error. Since this table still hadn't shipped past dev,
      the migration was regenerated in place again rather than layered,
      same as the fix above.

## Terminology

- [x] **"TV Show" vs "Show" consistency pass** (2026-08-21 23:00 added)\
      Site-wide audit — James wants the full "TV Show" used consistently
      rather than "Show" wherever it currently appears (nav label,
      headings, filter panel copy, etc.), in both en-GB and fr-FR. Done
      (2026-08-22): a full grep of `apps/web/src` for user-facing text
      confirmed every string lives in the two locale JSONs
      (`i18n/locales/en-GB` / `fr-FR`) — no hardcoded copy in components —
      so the pass was scoped to those. The en-GB nav label and page
      heading were already "TV Shows"; the inconsistency was in the rest
      of the copy, still bare "show"/"shows": `shows.filterLabel`
      (a screen-reader-only label via `Field`'s `hideLabel`, not visible
      text, but still in scope), `shows.empty`/`noMatches`/
      `noFilterMatches`, `showDetail.notFound`, `search.placeholder`, and
      three "Dropped shows" strings in `import.start.dropped`/
      `settings.database.droppedShows`/`.backup.description`/
      `.backup.confirmRestoreBody` — 9 keys total, all now "TV show(s)".
      fr-FR was deliberately left untouched (confirmed with James first):
      it already uses "série(s)" consistently everywhere a show is
      mentioned, and unlike English "show" (ambiguous with game
      shows/talk shows/etc., hence needing the "TV" qualifier), "série" is
      already unambiguously a TV series in French — inserting a literal
      "TV" there would just read as redundant. Verified live on
      `dev.rwnd.tv`: the dashboard search placeholder, a 404'd show page,
      an empty-filter-results state, and the Settings > Database panel
      (including the "Dropped TV shows (99)" count) all render the new
      copy in en-GB; switching the account's language to fr-FR and back
      confirmed French renders unchanged throughout.

## Settings page

- [x] **Horizontal rule under each panel's title** (2026-08-21 23:00 added)\
      Every panel on `SettingsPage.tsx` (Profile, API tokens, Database,
      Instance settings) — add a horizontal line under the `<h2>` title,
      before the panel's body content. Done (2026-08-22): a
      `border-t border-[var(--color-border)]` div under each panel's
      `<h2>` in `ProfileForm.tsx`/`TokensPanel.tsx`/`DatabasePanel.tsx`/
      `InstanceSettingsPanel.tsx` — a div rather than a literal `<hr>`, to
      match the border-div pattern `DatabasePanel.tsx`'s own Backups
      section already used for its internal separator. Verified live on
      `dev.rwnd.tv`: all four panels render the rule under their title.

- [x] **Backups section above Clear database** (2026-08-21 23:00 added)\
      In `DatabasePanel.tsx`, reorder so the Backups section renders
      before the Clear database checkboxes/button, not after. Done
      (2026-08-22): swapped the two blocks and moved the
      `mt-8 border-t border-[var(--color-border)] pt-6` top-separator
      styling from Backups (which had it as the second block) onto the
      Clear-database block (now second) — only applied when
      `backupsConfigured` is true, so a self-hoster without backups
      configured still sees Clear database with no stray top border, same
      as before. The panel's own description paragraph ("Permanently
      delete your own tracked data...") moved down with the
      checkboxes/button it actually describes, rather than staying
      pinned under the panel title. Verified live on `dev.rwnd.tv`:
      Backups (with its create button and existing backup list) now
      renders first, Clear database second with a clean separator between
      them.

- [x] **Confirmation dialog on Delete backup** (2026-08-21 23:00 added)\
      Delete currently fires immediately (matches `TokensPanel.tsx`'s
      Revoke button precedent) — James wants a confirm dialog before it
      actually deletes the file, same shape as Restore's existing
      confirmation. Done (2026-08-22): a `deleteTarget` state mirrors
      `restoreTarget`'s existing pattern exactly — the list row's Delete
      button now opens a confirm `Dialog` instead of calling
      `deleteBackup.mutate()` directly, with new `confirmDeleteTitle`/
      `confirmDeleteBody` keys in both locales (fr-FR included, unlike
      the terminology-pass item above — this is app behavior/copy
      parity, not the English-specific "TV Show" wording question).
      Verified live on `dev.rwnd.tv` with a real throwaway backup: Delete
      opens the dialog without deleting, Cancel closes it leaving the
      backup in the list untouched, and confirming actually deletes it
      and refreshes the list.

- [x] **Profile pictures** (2026-08-24 21:15 added, done 2026-08-25) — M2\
      James's ask, from real multi-account use (switching between his own
      "James Bulman" account and the managed-user "Carol Bulman" account
      while testing Plex webhook attribution): easy to lose track of
      which account you're currently on with nothing but a display name
      in the sidebar/settings to go on.\
      Design pass, James's picks: upload (not generated-only), stored as
      raw bytes directly in `users.avatar_image`/`avatar_mime_type`/
      `avatar_updated_at` (new nullable `bytea`/`text`/`timestamptz`
      columns) rather than a new `BACKUP_DIR`-style volume-mounted
      directory — no new env var, no new bind mount, nothing to configure
      for a self-hoster. 2MB/JPEG-PNG-WebP cap decided unilaterally (no
      image-processing dependency in this codebase to resize/compress
      instead), stated plainly rather than asked about.\
      Three new plain (non-`.openapi()`) routes on `auth.ts`, same
      reasoning as `webhooks.ts`'s existing Plex route: `PUT /auth/me/avatar`
      (multipart, `c.req.parseBody()`), `DELETE /auth/me/avatar`, and
      `GET /auth/me/avatar` (streams the bytes with the stored
      Content-Type, `Cache-Control: immutable` — safe since the frontend
      always requests it through a `?v=avatarUpdatedAt`-suffixed URL, so a
      new upload is a new URL rather than a stale cache hit). `userSchema`
      only ever carries `avatarUpdatedAt`, never the bytes/mimetype
      themselves — it's both the "has an avatar?" flag and the cache-bust
      key.\
      New `Avatar.tsx` (Sidebar.tsx + ProfileForm.tsx) renders the
      uploaded image when set, otherwise a generated fallback — same "no
      image → fall back to something derived from the title/name" shape
      as `PosterTile.tsx`'s poster fallback, but circular (not
      `PosterTile`'s fixed 2:3) and with a colour drawn from a small
      curated palette (hashed from the user's id) rather than
      `PosterTile`'s always-the-same grey, since the colour is itself part
      of what makes two accounts distinguishable at a glance. Sidebar.tsx
      had no user-identity element at all before this — added a new row
      (avatar + display name, linking to Settings — later Profile, see
      below), collapsing to just the avatar circle when the sidebar's
      collapsed to its icon rail. Placed below Log out, at the very bottom
      of the nav, not above the main nav list where it first shipped
      (James, 2026-08-25 — refers to it as "the Profile item").\
      Verified live on `dev.rwnd.tv`: uploaded a real image, saw it appear
      immediately in both Settings and the Sidebar (including the
      collapsed icon-rail state) once the query invalidated, removed it
      and confirmed both fell back cleanly to the initials avatar; the
      later reposition below Log out verified live too.

- [x] **Split Settings into a Profile page and a Settings page** (2026-08-25 added and done)\
      James's ask, immediately after "the Profile item" landed at the
      bottom of the sidebar (previous entry): rather than that row linking
      into the same page as API tokens/Database/Instance settings, give it
      its own Profile page, and move Log out onto it too.\
      New `ProfilePage.tsx` (`/profile`) renders `ProfileForm.tsx` (moved
      from `components/settings/` to a new `components/profile/`, since
      it's no longer shared with Settings) plus a new `LogoutCard.tsx` —
      the query-invalidation logic straight out of Sidebar.tsx's old
      `handleLogout` (the hard-won `removeQueries` + `invalidateQueries`
      fix from 2026-08-24, unchanged). `SettingsPage.tsx` now only renders
      `TokensPanel`/`DatabasePanel`/`InstanceSettingsPanel`. Sidebar.tsx's
      standalone Log out button was removed outright rather than kept
      alongside the new one — James's pick between the two options this
      was asked as: once the Profile item links straight to a page with
      its own Log out, a second copy in the sidebar was redundant, not
      worth keeping for quicker access.\
      i18n: `settings.profile.*` moved to a new top-level `profile.*`
      namespace in both locales (`profile.title` etc.), matching the
      existing convention every other top-level page follows (its own
      namespace, not nested under another page's); added `nav.profile`
      for the sidebar/breadcrumb label, reusing the existing `nav.logout`
      value for the new page's button text rather than adding a duplicate
      key. `ProfileForm.tsx`'s own `<h2>Profile</h2>` card heading was
      dropped — redundant now that the page's own `<h1>` says the same
      thing, the same "page h1, Card sections keep their own differently-
      worded h2" shape `ImportPage.tsx` already uses. `PageTitleEffect.tsx`
      picked up `/profile` in its breadcrumb map alongside the existing
      static sections.\
      Verified live on `dev.rwnd.tv`: `/profile` shows the profile form
      and a Log out button, `/settings` no longer shows the profile form,
      the sidebar's Profile item links to `/profile` not `/settings`, and
      clicking Log out there actually logs out (redirects to `/login`).

## TV Show pages

- [x] **Previous/next season navigation on the season page** (2026-08-21 23:00 added)\
      `SeasonDetailPage.tsx` — add `<`/`>` buttons to jump to the
      previous/next season without going back through the show page.
      Done (2026-08-22): chevron `Button`s, disabled at either end of
      `show.seasons` — already ordered by `seasonNumber` ascending
      server-side (see `apps/api/src/routes/library.ts`), specials (`0`)
      included, so adjacent array entries are exactly the previous/next
      season with no extra sorting needed. Navigates via `useNavigate()`
      rather than a `Link`, since the target season number is only known
      once `show.seasons` has loaded. Verified live on `dev.rwnd.tv`
      against True Blood (Specials + 7 real seasons): clicking through
      updates the poster/title/overview/episode grid correctly, `‹` is
      disabled on Specials and `›` is disabled on Season 7, and a direct
      URL landing on either boundary (not just navigating there from the
      show page) renders the same disabled state.\
      Follow-up (James, same day): moved from flanking the `<h1>` to the
      top-right corner of the page (their own row, `justify-between`
      against the "← {show}" back-link so both stay pinned to their
      corners regardless of whether `show` has loaded yet), and switched
      from the `ghost` Button variant to `secondary` for a visible
      border/background — `ghost` read as too subtle for a persistent
      nav control. Checked for horizontal overflow at a ~500px viewport
      via `document.documentElement.scrollWidth` vs. `window.innerWidth`
      after the reflow, since the button row's `shrink-0` group sits
      opposite a `w-fit` link with no explicit wrap handling — confirmed
      no overflow.

- [x] **"Watched" button must not log or count unaired episodes** (2026-08-22 13:00 added)\
      Two related bugs in the "Watched" button on both
      `ShowDetailPage.tsx` and `SeasonDetailPage.tsx`, for a currently-
      airing show. Done (2026-08-22): 1. `logMissingWatches`
      (`apps/api/src/routes/library.ts`) now excludes any episode with
      no or future `firstAired` before logging plays, in both the
      user-picked-date and `useReleaseDate` modes, for both the show-
      and season-level "mark watched" routes. 2. The purple/"fully
      watched" button state now compares watched count against what's
      actually aired, not the eventual total. Season page
      (`SeasonDetailPage.tsx`): a client-side filter over the episode
      list's existing `firstAired` field, since that page already
      fetches live per-episode air dates. Show page
      (`ShowDetailPage.tsx`): needed real data first, since the cached
      `seasons.episodeCount` is TMDB's eventual/planned total with no
      per-episode air dates behind it — added a new `airedEpisodeCount`
      column on `seasons`, computed by the metadata refresher
      (`apps/api/src/metadata/refresh.ts`): a past season, or any
      season once the show itself has finished, is assumed fully aired
      (no extra fetch); only a still-airing show's _current_ season
      gets one extra `getSeason()` call per refresh to count real
      aired episodes. Surfaced as a new `airedEpisodes` aggregate on
      `showDetailSchema`, deliberately separate from `totalEpisodes` —
      the progress bar still shows the eventual total, only the
      button's purple state changed, per the original note that these
      were separate questions. Backfilled via a new "never had an
      aired-count computed" refresher clause (same pattern as the
      existing genres/voteAverage backfill clauses), so existing shows
      pick it up on their next pass rather than staying null forever.

- [x] **Episode pages** (2026-08-21 23:00 added, scoped 2026-08-22)\
      No dedicated page per episode yet — only the season grid
      (`SeasonDetailPage.tsx`) and its inline watch toggle. Needed
      scoping: what an episode page shows beyond what the season grid
      already does. Scoped with James: full-size still image, full
      overview text, air date, runtime, the watched-toggle/log-
      additional-watch actions, plus this episode's own watch-history
      list; reachable by clicking an episode tile's thumbnail or title
      on the season grid. Done (2026-08-22): new
      `EpisodeDetailPage.tsx` at
      `/shows/:slug/season/:seasonNumber/episode/:episodeNumber`,
      sourced entirely from data the season query already returns
      (`seasonEpisodeSchema`) plus the existing on-demand
      `episodeWatches` endpoint (previously only fetched for the
      unwatch-confirmation dialog, here shown unconditionally as a
      read-only list) — no new backend endpoint needed. The
      watch-toggle/additional-watch/unwatch mutation logic that
      `EpisodeCard` (`SeasonDetailPage.tsx`) already had was pulled
      into a shared hook (`use-episode-watch-actions.ts`) rather than
      duplicated, since it's now used by two real call sites and the
      aired/unknown-watch guard rules need to stay identical between
      them. `EpisodeCard`'s thumbnail and title became a `<Link>` to
      the new page; the overlaid watched-toggle/"+" buttons keep
      working independently since they paint after (and on top of) the
      link within the same relative container. Verified live on
      `dev.rwnd.tv`: navigated in via both the thumbnail and title,
      logged then selectively removed an additional watch (reverting
      to the original single watch), confirmed the unwatched-episode
      state (no "+" button, "Not watched yet." history) and that the
      overlaid grid buttons still open their dialogs rather than
      navigating.\
      Follow-up (James, same day): full width (was the narrower reading
      column) and previous/next episode chevron buttons matching the
      season page's own previous/next season nav — same top-right
      corner, `secondary` variant, disabled at either end of the
      current season's episode list (doesn't cross into an adjacent
      season, same scope as the season page's own nav not crossing
      shows). Verified live: full-width layout renders correctly,
      clicking through updates the page, and both chevrons disable
      correctly at the season's first/last episode.
- [x] **Poster thumbnail briefly resizes on "Refresh metadata"**
      (2026-08-30 13:55 added, done 2026-08-31)\
      Root-caused live via `getBoundingClientRect` measurement on
      dev.rwnd.tv rather than eyeballing screenshots (same method as the
      2026-08-26 layout-bug hunt): the poster container's flex row had no
      `items-start`, so flexbox's default `align-items: stretch` forced
      the `aspect-[2/3]` poster box to match the (often taller) text
      column's height instead of its own aspect ratio — measured at
      317.33px tall against an expected 288px even before touching
      anything. Clicking "Refresh metadata" adds a "Refreshed." success
      line to the text column, growing it by one line (28px), which grew
      the stretched poster box in lockstep (317.33px → 345.33px,
      confirmed) — the "resize" James saw. This is the exact same
      latent bug found and fixed on `MovieDetailPage.tsx`/
      `EpisodeDetailPage.tsx` back on 2026-08-26 (see "TV Show pages"
      above), deliberately left unfixed on Show/Season pages at the time
      since it hadn't been asked for — now fixed there too with the
      identical one-line `sm:items-start` addition (kept the existing
      `sm` breakpoint rather than the `lg` MovieDetailPage/
      EpisodeDetailPage also switched to, since that breakpoint change
      was a separate cosmetic choice, not part of the actual fix).
      `SeasonDetailPage.tsx` had the identical unfixed pattern (no
      trigger there yet, but the same defect) — fixed in the same
      pass after checking scope with James first. Verified live on
      dev.rwnd.tv both before and after rebuilding the container: poster
      height measured exactly 288px on both the Show and Season pages,
      unchanged after triggering "Refresh metadata" (Show page) and after
      a fresh reload (Season page, which has no equivalent trigger of its
      own to test against). `pnpm lint`/`typecheck`/`format:check` all
      clean.

## Season pages

- [x] **Subheading with year, TMDB score, and TMDB link** (2026-08-22 12:00 added)\
      `SeasonDetailPage.tsx` should get the same subheading treatment
      `ShowDetailPage.tsx` already has: the year the season's first
      episode aired, the TMDB review score badge, and a link out to
      the TMDB _season_ page specifically. Done (2026-08-22): year
      derived client-side from the season's existing `airDate`; the
      TMDB score needed a new `voteAverage` field threaded through
      `ProviderSeason`/`TmdbProvider.getSeason()` (TMDB's season
      response carries its own `vote_average`, separate from the
      show's) and `seasonDetailSchema`, with a `season.seasonNumber`
      appended to the show's TMDB URL for the link
      (`themoviedb.org/tv/{tmdbId}/season/{seasonNumber}`). A season
      `vote_average` of exactly 0 is treated as unrated rather than a
      real zero score, same reasoning as the show-level field but
      more important here since TMDB's season response carries no
      `vote_count` to disambiguate a genuine 0 from "no votes yet."
      Verified live on `dev.rwnd.tv`: Ahsoka Season 1 shows "2023 ·
      TMDB 6.8" linking to `themoviedb.org/tv/114461/season/1`, and
      its Specials season (TMDB has no votes for it) shows just
      "2024" with no rating badge or stray separator.\
      Follow-up (James, same day): asked why a single-season show's
      season score differs from its show score
      (`themoviedb.org/tv/296286`) — not a bug. TMDB tracks the show
      and each season as separate rated entities with independent
      vote pools, confirmed live (that show's `voteAverage` was 8.96
      for the show vs. 8.1 for Season 1). Also found TMDB's own
      website no longer shows the classic `vote_average` at all — it
      now shows a newer "Content Score"/"Vibes" percentage (94% show
      vs. 81% Season 1 for that same title), a different metric
      entirely from the API field this app reads, so the numbers
      shown on TMDB's site were never going to match rwnd.tv's either
      way.

- [x] **Episode tile watched badge should show watch count** (2026-08-22 12:30 added)\
      The round watched-toggle badge on each episode tile
      (`SeasonDetailPage.tsx`, top-right of the thumbnail) always
      showed `CheckIcon` when watched. Done (2026-08-22): when
      `episode.watchedCount > 1`, the badge now shows the count (e.g.
      "3") instead of the tick — same threshold already used for the
      "watched Nx" text line below the title. Verified live on
      `dev.rwnd.tv`: episode 24 of _A Certain Scientific Railgun S_
      (watched 3 times) shows a "3" badge, every other watched episode
      on that season still shows the tick.

- [x] **Selective removal in the per-episode unwatch dialog** (2026-08-22 12:45 added)\
      `UnwatchConfirmDialog.tsx` listed every logged watch but removing
      always cleared all of them via one `onConfirm`. Done (2026-08-22):
      a tick box per watch, ticked by default; title/button copy switches
      to new `titleSelected`/`removeSelected` keys once at least one
      watch is unticked, back to `titleMultiple`/`removeAll` once every
      watch is ticked again; remove button disabled at zero ticked. The
      per-episode DELETE route (`apps/api/src/routes/library.ts`) now
      takes a `{ ids }` body (`removeEpisodeWatchesRequestSchema`) scoped
      to the episode/user regardless of what's sent, rather than always
      clearing everything; the GET route now returns each watch's own
      `id` alongside `watchedAt` (`episodeWatchesSchema`) so the ids
      exist to select by.\
      Regression found during verification (James, same day): two
      watches sharing an identical timestamp — realistic here because of
      Trakt's `1900-01-01` "unknown date" sentinel, which several
      rewatches can genuinely share — were seen both getting removed
      when only one was ticked, not reproducible on demand. Root cause
      was two compounding bugs: (1) `ORDER BY watchedAt DESC` alone gives
      Postgres no guarantee of a stable order between tied rows across
      separate queries, and (2) the dialog's "tick everything" reset
      effect re-ran on any change to the fetched watch list, not just on
      open — so a background refetch returning the tied pair in a
      different order looked like "new data" and silently wiped the
      user's unticking back to "everything selected." Fixed by
      tie-breaking both `ORDER BY` clauses on `id` (deterministic
      regardless of ties) and by only applying the reset once per open
      (a ref guard) rather than on every `watches` reference change.
      Verified live by deliberately creating two `1900-01-01` watches on
      one real episode: three repeated fetches returned the identical
      order, and unticking one of the two identical-looking rows removed
      precisely that one by id, leaving its twin. Added two regression
      tests for the tie case specifically (order stability across
      repeated fetches, and selective removal of one of two
      identical-timestamp watches).\
      Follow-up (James, same day): the dialog listed an unknown-date
      watch as the literal "01/01/1900, 00:00" instead of reading like
      one. Done: reused the existing `UNKNOWN_WATCHED_AT` sentinel
      constant and `history.unknownDate` ("Unknown date") copy — same
      convention `HistoryPage.tsx` already uses for grouping these —
      rather than inventing new wording.

## General

- [x] **A way to log an additional watch without going through History** (2026-08-21 23:00 added, detailed 2026-08-22 12:15)\
      Right now logging a rewatch of something already fully watched
      means going to the History page. Done (2026-08-22): a square,
      icon-only (plus icon) secondary button next to the existing
      "Watched" button on both `ShowDetailPage.tsx` and
      `SeasonDetailPage.tsx`, shown only once some watches already
      exist (`show.firstWatchedAt`/`watchedEpisodes > 0`
      respectively). Unlike "Watched", clicking it always logs a new
      watch for every episode in scope regardless of current watched
      state — opens the same `WatchDateDialog` used for the initial
      "Watched" click. Backed by a new `additional: true` flag on
      `markShowWatchedRequestSchema`: `logMissingWatches`
      (`apps/api/src/routes/library.ts`) skips its "already watched"
      filter when set, but still excludes unaired episodes exactly as
      before. Verified live end-to-end (logged an additional watch for
      a whole season including previously-unwatched aired episodes,
      confirmed unaired ones stayed untouched, then reverted).\
      Follow-up (James, same day): also wanted the same thing
      per-episode — a hover-revealed plus button to the left of the
      watched-toggle badge on each episode tile in the season grid,
      opening the same per-episode watch-date dialog. Done: no backend
      change needed here, since `POST /plays` (already used for the
      first-watch flow) has no "already watched" dedup to begin with —
      it was just a matter of exposing a second entry point to the
      same `markWatched` mutation already in `EpisodeCard`. Verified
      live: hovering an already-watched tile reveals the button
      (confirmed via computed styles and a zoomed screenshot), logging
      a watch through it incremented that one episode's count without
      touching its existing watch, then reverted.

## Spoiler protection

- [x] **Blur/hide spoiler content for unwatched episodes** (2026-08-22 10:45 added, done 2026-08-23)\
      Done: a new per-user `spoilerProtectionEnabled` column (on by
      default, toggle in `ProfileForm.tsx`'s Profile panel) gates a new
      `SpoilerGuard.tsx` component — blurs a spoiler-ish block behind a
      click-to-reveal overlay, never persisting the reveal (new state
      each mount, so navigating away and back re-hides everything).
      Scope ended up wider than the original title: episode stills,
      titles, and overviews on both `SeasonDetailPage.tsx`'s season grid
      and `EpisodeDetailPage.tsx`, _and_ (added at James's request) the
      TV show and season description paragraphs on `ShowDetailPage.tsx`/
      `SeasonDetailPage.tsx`, blurred until fully watched (reusing each
      page's existing `fullyWatched` value). Episode titles are swapped
      for the generic "Episode N" label rather than blurred, but share the
      same reveal condition as the still/overview rather than being
      independent — clicking reveal shows the real title too (James:
      titles were originally watched-only, tied to nothing you clicked,
      but that meant revealing the still still left a generic title next
      to it, which read as broken). The season grid's still image doesn't
      use `SpoilerGuard` directly — its reveal button would nest inside
      the tile's existing `<Link>`, invalid HTML — so it hand-rolls the
      same blur/button pattern as a Link sibling instead, matching the
      existing plus/toggle-button precedent in that file. That reveal
      button started as a full-cover overlay (blocking the Link
      underneath), but James found that meant two clicks to open an
      unwatched episode's page — one to reveal, one to actually navigate
      — so it's now a small top-left corner icon instead (same size/style
      as the toggle/plus buttons it shares the tile with), leaving the
      rest of the tile free to navigate in one click without revealing
      anything. On `EpisodeDetailPage.tsx`, the still, title, and overview
      all share one reveal action (revealing any un-blurs/un-swaps all
      three) since they're presented as one episode-content block.
      Decided with James up
      front via a quick round of questions: on by default; still, title,
      and overview all count as spoiler-ish (air date doesn't); a reveal
      only lasts for that page view; and (to avoid overclaiming — the
      Dashboard On Deck/Up Next rows don't exist yet) the show/season
      description blur only describes what it does today, not
      not-yet-built Dashboard behaviour. Verified live on dev.rwnd.tv:
      blur + reveal on an unwatched season/episode, the setting toggle
      turning all of it off/on immediately, and watched episodes/fully-
      watched show+season never blurred in the first place.

## Dashboard

- [x] **"On Deck" row** (2026-08-21 23:00 added, done 2026-08-23)\
      Done: a new `GET /library/on-deck` route and a matching
      `OnDeckRow.tsx` component above the Dashboard's search box — one
      card per show with a real-dated play in the last 30 days (the
      1900 "unknown date" sentinel doesn't count) that isn't dropped and
      has an aired-but-unwatched episode next, each card linking straight
      to that episode's own page rather than the show page, so clicking
      it doubles as "continue". Decided with James up front: horizontal
      scroll rather than a hard cap when more shows qualify than fit (a
      Netflix-style row, and what makes the "mobile-specific treatment"
      the original TODO worried about unnecessary — the row just scrolls
      sideways instead of needing a separate narrow layout); poster +
      "S{{season}} E{{episode}}" caption, reusing `PosterTile.tsx` rather
      than a bespoke card (needed a new optional `className` prop on it
      so the row's fixed-width flex tiles could override the grid-sized
      default).\
      "Next episode" can't be computed in SQL — an unwatched episode has
      no local row at all until something resolves it (see
      `resolveEpisode`'s doc comment in `apps/api/src/lib/media.ts`), so
      the route runs one query to find recently-watched/non-dropped
      candidates plus each one's furthest-watched season (specials
      excluded), then a new `findNextUnwatchedEpisode()` walks forward
      season-by-season from _that_ season (not season 1) calling the
      provider until it finds an aired-and-unwatched episode or runs out
      of seasons — starting from actual progress rather than the
      beginning is what keeps a many-season show cheap to check. Widened
      the existing `ResolvedEpisode`/`resolveSeason` (exported, was
      module-private) to carry `episodeNumber` rather than duplicating
      that query shape.\
      Hit the same "bare `Date` into a drizzle `sql`-derived column"
      gotcha documented elsewhere in this file (per-user show state
      section) — comparing a CTE column built from a raw `sql` aggregate
      against a plain `Date` via `gt()` threw `ERR_INVALID_ARG_TYPE` at
      runtime (passed typecheck fine, only failed against real Postgres);
      fixed with `.toISOString()` plus an explicit `::timestamptz` cast
      in a raw `sql` comparison instead of the query-builder helper.
      Verified live on dev.rwnd.tv: correct next-episode numbers against
      a live season's actual watched/aired state, the card linking
      straight to that exact episode, and the row scrolling (not
      wrapping or breaking) at a 390px-wide viewport.

- [x] **"Up Next" row** (2026-08-21 23:00 added, done 2026-08-23)\
      Done: a new `GET /library/up-next` route and `UpNextRow.tsx`,
      mirroring On Deck above but for the next _upcoming_ (unaired)
      episode instead of the next unwatched-but-aired one — same
      candidate shows (recently-watched, non-dropped), same
      horizontal-scroll row, same `PosterTile.tsx` card, linking to that
      episode's own page. Factored the two routes' shared "which shows
      qualify" query out into `getRecentlyWatchedCandidates()` rather
      than duplicating it, since On Deck and Up Next start from exactly
      the same set. Added `findNextAiringEpisode()` alongside
      `findNextUnwatchedEpisode()` in `media.ts` — same forward
      season-by-season scan from the viewer's furthest-watched season,
      just hunting for the first `firstAired > now` instead of the first
      aired-and-unwatched one; no watched-status check needed there,
      since an unaired episode can't have a logged watch (`POST /plays`
      already rejects that).\
      Settled three things with James up front rather than guessing: same
      30-day recency window as On Deck (not "any watch ever", simpler and
      consistent); the two rows are fully independent, so a show can
      appear in both at once (behind on aired episodes _and_ have
      something upcoming) rather than Up Next hiding shows On Deck
      already covers; and the card caption shows the air date too
      ("S2 E5 · 3 Sep"), unlike On Deck's plain "S2 E5", since knowing
      _when_ is the whole point of this row. Widened the shared
      `NextEpisode` return type with `firstAired` for this (On Deck
      doesn't use it, but both functions return the same shape).
      Up Next's heading is an `<h2>`, not On Deck's `<h1>` — see
      OnDeckRow.tsx's own doc comment on why promoting whichever row
      happens to be non-empty isn't worth the coupling.\
      Verified live on dev.rwnd.tv: correct next-airing episode/date
      against a live season, the card linking straight to that episode
      (shown correctly as not-yet-aired, "Mark watched" disabled), and a
      show appearing in both rows at once with different episode numbers
      in each, confirming they really are independent.

- [x] **Loading-order layout shift on Dashboard** (2026-08-24 22:35 added, done 2026-08-25)\
      James's observation, live: History appeared at the top of the page
      first, then got shoved down a moment later once Continue Watching
      and Upcoming popped in above it — root cause was `OnDeckRow.tsx`/
      `UpNextRow.tsx` returning `null` while loading (per-show
      next-episode resolution is slow) while History's plain `GET /plays`
      query resolved fast and rendered alone at the top, despite being
      last in `DashboardPage.tsx`'s JSX.\
      Done, James's pick between the two options this TODO left open:
      skeleton placeholders (`RowSkeleton.tsx`) reserving each row's final
      position from first paint, rather than holding the whole group's
      render until every query settles. First pass under-reserved height
      — one placeholder line below the poster box instead of two — since
      `PosterTile.tsx` always renders both its own title `<h2>` and
      whatever's passed as `children` (the caption every Dashboard row
      uses), each separated by `PosterTile`'s own `gap-2`; James caught
      the residual jump from a real before/after screenshot comparison on
      dev.rwnd.tv, fixed by giving the skeleton two placeholder lines
      matching that exact structure. Verified live on dev.rwnd.tv after
      the fix: all three rows occupy their final position from first
      paint, nothing moves as each resolves into real content.

- [x] **Upcoming row excluded today's episodes, and human-friendly relative dates** (2026-08-25 added and done)\
      James noticed Upcoming looked like it only ever showed episodes from
      tomorrow onward, never today's — correct: `findNextAiringEpisode`
      (`apps/api/src/lib/media.ts`) compared an episode's date-only
      `firstAired` (see `schema.ts` — no time-of-day) against the current
      _instant_, so "today" parsed as midnight today, which is never
      later than "now" once any time has passed. Fixed by comparing
      against the start of today instead. That alone would have let an
      already-watched today's episode keep showing as "upcoming" though
      — unlike a strictly-future episode, today's can already have a
      logged watch (`POST /plays`/`findNextUnwatchedEpisode` both already
      treat "today" as watchable) — so `findNextAiringEpisode` picked up
      the same watched-status exclusion `findNextUnwatchedEpisode` already
      had, which needed threading `userId` through to it from
      `GET /library/up-next`.\
      Same session, James's follow-up idea: replace the bare "24 Aug"-
      style date on the Dashboard's Continue Watching/Upcoming/History
      tiles with "Yesterday"/"Today"/"Tomorrow" where applicable, and,
      just for Upcoming, a weekday name ("Wednesday") for a date more
      than a day out but still within the coming week, falling back to
      the existing day/month format beyond that. New
      `formatDashboardDate()` (`apps/web/src/lib/date.ts`) — a day-diff
      against local midnight, `Today`/`Yesterday`/`Tomorrow` from new
      `common.today`/`yesterday`/`tomorrow` i18n keys, an optional
      `weekdayWithinDays` window (0 for History/Continue Watching, which
      never show a future date; 7 for Upcoming) for the weekday case —
      used by all three row components (`HistoryRow.tsx`, `OnDeckRow.tsx`,
      `UpNextRow.tsx`) in place of their previously-duplicated inline
      `toLocaleDateString` call.\
      Verified live on dev.rwnd.tv, both pieces together: Upcoming now
      shows two shows' next episodes dated "Today", one "Tomorrow", one
      two days out correctly as "Thursday", and one ten days out correctly
      still as "4 Sept" (past the 7-day window); History correctly shows
      "Today"/"Yesterday" for today's and yesterday's plays and falls back
      to "24 Aug"-style dates further back; Continue Watching, unaffected
      by the weekday window, still falls back to the day/month format for
      its (always past, often more-than-a-day-old) dates.

- [x] **Calendar of upcoming episodes, rescoped as webcal/iCal subscription feeds** (2026-08-23 15:33 added, M4'd 2026-08-28, rescoped and done 2026-09-04)\
      James redirected this from an in-app view to something bigger in one
      dimension, smaller in another: personal webcal/iCal feeds pasted
      into an external calendar app (Google/Apple/Thunderbird/etc), the
      way he already does for an F1 calendar. Two feed types, one row per
      user each: **History** (one event per watched movie/episode,
      watched-only — narrower than the app's own History/Activity page)
      and **TV Shows** (one event per upcoming episode air date, for
      shows the user follows — same candidate rule as the Dashboard's Up
      Next row). A **Movies feed and an in-app UI that consumes these
      same feeds were both explicitly deferred**, see TODO.md.\
      New `calendar_feeds` table (one row per user per feed type, unique
      on `(user_id, feed_type)`), token stored both hashed (lookup) and
      AES-256-GCM encrypted (`lib/crypto.ts`) since a subscription URL
      must be re-copyable indefinitely, unlike a one-time-reveal API
      token — gated on the optional `ENCRYPTION_KEY` env var, same
      `calendarFeedsAvailable` pattern as MFA. Hand-rolled RFC 5545
      writer (`apps/api/src/lib/ics.ts`, 13 unit tests) rather than a
      dependency: correct CRLF line endings, 75-*octet* (not character)
      line folding, `DTEND` exclusivity for all-day events, TEXT
      escaping, and a stable `DTSTAMP`/`UID` scheme so a subscribing
      client updates events in place across refreshes instead of
      duplicating them. `queue.ts`'s On Deck/Up Next candidate logic was
      split into a provider-agnostic half (`lib/followed-shows.ts`,
      shared with the new feed) and a provider-hydration half
      (`hydrateProviderTargets`), which only On Deck/Up Next still need.
      Route shape mirrors the Plex webhook precedent: `GET
      /calendar/:token/feed.ics` takes the bearer secret as a URL path
      segment (a calendar client can't send a custom auth header), rate-
      limited per-token; management CRUD lives at `/calendar-feeds`.\
      **Follow-up shipped same day**: James found a real gap live on
      dev.rwnd.tv — a show he'd watched to completion months earlier
      (Star Trek: Starfleet Academy, last watched 2026-03-13) and never
      watchlisted had silently vanished from its own TV Shows feed once
      the inherited 30-day "recently watched" window passed, confirmed by
      querying dev's database directly (no watchlist row, no dropped row,
      episodes correctly cached locally — the row just no longer counted
      as "followed"). Fixed with a new per-feed `includeAllWatched`
      setting: `getFollowedShows`'s existing `windowDays` option
      (`apps/api/src/lib/followed-shows.ts`, added during the original
      pass for exactly this future need) now accepts `null` to drop the
      recency cutoff entirely rather than just widen it.\
      Verified live: deployed to dev.rwnd.tv, `GET /settings` confirmed
      returning `calendarFeedsAvailable: true` and a clean migration run
      before any manual testing; James created both feed types through
      the real Settings UI, subscribed from Thunderbird (Windows — no
      Mac available), and confirmed both populated correctly, including
      the `includeAllWatched` fix bringing Starfleet Academy's episodes
      back. Google Calendar's own subscription-refresh lag was ruled out
      as a false alarm along the way (a live check of James's actual
      Google Calendar showed the TV Shows feed correctly populated with
      both past and future dates once Google got around to re-fetching);
      dev.rwnd.tv was briefly made public and then reverted to private
      once real-client testing was done, since Google/Apple fetch a
      subscribed URL from their own servers rather than the client
      device.\
      **Second follow-up, same day**: James asked for the episode/movie
      synopsis as each event's `DESCRIPTION`, respecting the normal
      spoiler rule (only shown if already watched, or
      `spoilerProtectionEnabled` is off). Episode overview turned out not
      to be cached anywhere — the season detail route
      (`apps/api/src/routes/library/seasons.ts`) had always fetched it
      live per page view — so this needed a new nullable
      `episodes.overview` column, persisted by `resolveSeason`
      (`apps/api/src/lib/media.ts`, `ProviderEpisode.overview` was
      already being fetched and discarded on every `getSeason()` call)
      plus a capped, self-terminating one-off backfill drain in
      `apps/api/src/metadata/refresh.ts` (mirroring the existing
      per-episode IMDb-id backfill, but keyed on season since one
      `getSeason()` call fills a whole season's overviews at once) using
      a new `overviewCheckedAt` "we asked, not we found" column — without
      it, a season with any permanently synopsis-less episode (an unaired
      one) would look like a candidate forever and get re-fetched every
      pass.\
      A second, independent bug surfaced along the way: DTSTAMP was
      derived only from each row's own `createdAt`, which never changes
      again once a play is logged or an episode is first inserted — so a
      description backfilled well after the fact never advanced DTSTAMP,
      leaving already-cached clients with no signal to re-fetch it. Fixed
      via a new `latestOf()` helper picking the later of a row's
      `createdAt` and the referenced content's own last-touched timestamp
      (`overviewCheckedAt` for episodes, `movies.metadataRefreshedAt` for
      movies).\
      A third, more subtle bug was found live, the hard way: the TV Shows
      feed's per-episode "has this user watched it" check was a
      correlated `EXISTS` subquery hand-written as a raw `sql` fragment
      inside a single-table (`FROM episodes`, no joins) query. Drizzle
      renders every column reference in a joinless query unqualified
      (safe at the outer level, since only one table is in scope there) —
      but that same blanket un-qualification also stripped the table
      prefix *inside* the subquery's own nested scope, where a bare `id`
      is ambiguous between the correlated `episodes.id` and the
      subquery's own local `plays.id`. Postgres resolved it to the
      innermost table, so the check silently compared a play against its
      own row id and was always false — every episode in the feed came
      back "unwatched," permanently hiding every description behind the
      spoiler check regardless of real watch status, while the History
      feed (already a multi-table join, so unaffected by the same
      un-qualification pass) showed descriptions correctly the whole
      time — the discrepancy between the two feeds is what pointed at a
      real bug rather than a client caching quirk. Root-caused by logging
      the query's own `.toSQL()` output directly rather than guessing
      further, then fixed by switching to a real `LEFT JOIN` +
      `bool_or(...)` aggregate (grouped by `episodes.id` alone, valid per
      Postgres's primary-key functional-dependency rule) — a join forces
      every reference to be qualified for real disambiguation, which this
      class of bug can't survive. Worth remembering generally: a
      hand-written raw-`sql` fragment nested inside a joinless Drizzle
      query is not safe to assume keeps its own column qualifiers.\
      Verified live on dev.rwnd.tv end-to-end, including the exact
      episode James flagged (Star Trek: Starfleet Academy — S01E01):
      confirmed via direct `psql` queries that `overview`/
      `overviewCheckedAt` were populated (both via the show's own
      "Refresh metadata" button and the backfill's first pass filling 100
      seasons on container startup), then confirmed the description
      appeared correctly in a freshly resubscribed Thunderbird calendar
      after the join fix shipped.

- [x] **History calendar feed: timed events instead of all-day** (2026-09-04 added, done 2026-09-05)\
      History events now carry a real `DTSTART`/`DTEND` (UTC instants) instead
      of an all-day `VALUE=DATE`: end at `plays.watchedAt` (see the
      watchedAt-direction correction below for why it's the end, not the
      start), start at end minus the episode's/movie's runtime, pushed later
      if that would overlap the *previous* play chronologically.
      `apps/api/src/lib/ics.ts`'s `IcsEvent`
      became a discriminated union (`IcsAllDayEvent` | `IcsTimedEvent`) rather
      than growing optional fields; the TV Shows feed stays all-day
      regardless, since `episodes.firstAired` has no time-of-day to build an
      instant from. Emitted as plain UTC with no `VTIMEZONE`: `users.timezone`
      turned out to never actually be set by the app in practice (no UI
      writes it), so it's `'UTC'` on every real account and a `VTIMEZONE`
      block would add DST-rule machinery for nothing. A tied timestamp (a
      bulk-logged batch) isn't treated as "subsequent," so tied plays keep
      full runtime and stack rather than collapsing to zero length.\
      Runtime fallback, measured rather than guessed against production data
      before deciding: own `runtimeMinutes`; else the median of the show's
      other episodes (`percentile_cont`, a separate top-level query rather
      than a nested subquery, following the join-qualifier lesson two entries
      up); else a flat 30 minutes. Only 38 of 10,701 real episode plays (8
      shows, always whole-season gaps) needed any fallback at all, and movie
      runtime was 100% present.\
      **A second, bigger defect surfaced investigating those 38**: pressing
      "Refresh metadata" on an affected show updated its overview but never
      its episode runtimes. Root cause was two-fold — `resolveSeason`
      (`apps/api/src/lib/media.ts`) only ever asks the *primary* provider
      (deliberate per [ADR 0006](adr/0006-multi-provider-metadata.md)'s own
      "will need source-tagging" note), and its `onConflictDoUpdate` treated
      `runtimeMinutes` as write-once. All 31 shows missing a runtime were
      `metadata_source: 'tmdb'`; 29 already had a stored `tvdb` id. Fixed
      with a **field-scoped** cross-provider fallback rather than widening
      `resolveSeason` itself (which sits on hot paths — Up Next, both
      "Watched" buttons, webhook ingest, CSV import — where a second provider
      call on every hit would double traffic for the ~99% of seasons that
      don't need it): `resolveSeason`'s own conflict handling now coalesces a
      still-null runtime from the *same* provider on a later resolve; a new
      targeted backfill (`apps/api/src/metadata/refresh.ts`,
      `fillSeasonRuntimesFromFallback`/`backfillEpisodeRuntimes`/
      `backfillShowEpisodeRuntimes`, run from both the nightly sweep and the
      manual refresh button) tries every *other* configured provider. Guarded
      against TMDB/TVDB episode-numbering disagreements — an OVA/recap one
      provider files differently can shift every later `episodeNumber` — with
      Gate A (the fallback's episode count for a season must match the
      primary's own cached `seasons.episodeCount`) and Gate B (a per-episode
      air-date cross-check). New `episodes.runtime_checked_at` column, same
      "we asked, not we found" convention as `overview_checked_at`/
      `imdb_checked_at`.\
      **Gate B needed a live correction.** Verified live on dev.rwnd.tv
      against the real (production-mirrored) library: 13 seasons filled on
      the first sweep, 0 errors, but Keep Your Hands Off Eizouken! only
      filled 1 of 12 episodes. James caught a real TVDB data wrinkle along
      the way — TheTVDB lists two unrelated series under the same English
      title, the 12-episode 2020 anime and a 6-episode 2020 live-action drama
      adaptation with different cast — but confirmed via TVDB's own API that
      the fallback had matched the correct one (Gate A's episode-count check
      would have caught a wrong match to the other regardless, 6 vs. 12).
      The real cause was narrower: TVDB and IMDb agree on 2020-01-06 for
      episode 1, TMDB alone recorded 2020-01-05, a probable JST-midnight
      rounding quirk in TMDB's own data, confirmed live rather than assumed.
      Gate B now tolerates a 1-day difference (`AIR_DATE_TOLERANCE_DAYS`) —
      loose enough to absorb that, tight enough that a real mismatch still
      reads as weeks or months apart. Re-verified after the fix: Eizouken
      12/12 and Isekai Quartet 23/23, matching TVDB's real values exactly;
      every one of the original 8 affected shows fully resolved.\
      Verified live end-to-end: dev sweep output, direct `psql` checks
      against the real values, and James subscribed the History feed in
      Thunderbird and confirmed real timed blocks (not all-day banners),
      correct stacking for back-to-back anime episodes, and plausible
      durations throughout.\
      **A third defect, the most fundamental one, surfaced from that same
      live Thunderbird check**: James noticed a Formula 1 practice session's
      block sat well after the moment he actually stopped watching, and ran
      a controlled test to confirm it precisely — start an episode, note the
      wall-clock time, note it again on finish. Real window: 01:30:44 to
      01:54:26 UTC (23m42s, matching the episode almost exactly). Logged
      `watched_at`: 01:51:52 UTC — 89.2% through the episode, not at the
      start. Root cause: `plays.watchedAt` records when playback *finished*
      everywhere it's produced, not when it started — Plex's
      `media.scrobble` webhook fires at its own "watched" threshold near the
      end (`apps/api/src/routes/webhooks.ts` stamps `new Date()` on
      receipt), and the manual watch-date dialog's own default mode is
      literally "justFinished," with its "now watching" mode computing `now
      + runtime` as the *predicted finish* rather than logging a start
      (`apps/web/src/components/library/WatchDateDialog.tsx`). The feature
      had been built and shipped with exactly the opposite assumption
      (`DTSTART = watchedAt`, `DTEND = start + runtime`), so every event
      depicted the viewing window shifted forward by roughly its own
      runtime, mostly *after* the person had actually stopped watching —
      confirmed as a live, visible symptom in James's own second
      Thunderbird screenshot (a "A Certain Scientific Railgun" block sitting
      well after Formula 1 ended, not overlapping when it was actually
      watched at all). Fixed by flipping both the anchor (end at
      `watchedAt`, start at end minus runtime) and the overlap clamp's
      direction (push the start later against the *previous* play's own
      end, rather than cutting the end short against the *next* play's
      start) — `apps/api/src/calendar/build.ts`. Worth remembering
      generally: a "when X happened" timestamp on a completed activity is
      easy to silently assume means "when it started," and the assumption
      can survive code review and a full test suite (this one did, twice)
      because nothing about the shape of the bug looks wrong in isolation —
      only comparing against a real, precisely-timed live event exposed it.

- [x] **TV Shows calendar feed misses a show between seasons** (2026-09-04
      added, done 2026-09-05)\
      Root cause was narrower than first suspected: `refreshOneShow`
      (`apps/api/src/metadata/refresh.ts`) picked "current season" as the
      highest season number with any episodes at all, but TMDB routinely
      lists a still-empty *or* already-populated next-season stub with a
      higher number than the season genuinely mid-run — confirmed live on
      the reference instance against Professor T (season 5 stub, 6
      episodes, no air date, while season 4 had been airing since
      2026-08-19 with zero local `episodes` rows) and The Pitt (same
      shape). The stub outranked the real season, so the real one's
      episodes were never resolved into the local `episodes` table, and
      the calendar feed (deliberately read-only over cached tables, per
      that file's own doc comment) had nothing to emit for it. Up Next
      never showed this gap because its live `scanSeasonsForEpisode`
      (`apps/api/src/lib/media.ts`) walks every local `seasons` row and
      resolves each on the spot, materializing episodes as a side effect;
      the `seasons` row for the missing season did exist, only its
      `episodes` rows didn't.\
      Fix: "current season" is now the highest season with an air date on
      or before today (started airing), not the highest season number with
      episodes; every season with an air date null or in the future
      (announced but not yet aired) is resolved unconditionally,
      regardless of `shows.status` — closing the related case of a show
      TMDB still calls 'Ended'/'Canceled' at the moment its renewal is
      announced, which previously never got the new season's episodes
      fetched at all because the fetch was gated on `isAiring`. A new
      `findStaleShows` clause makes such a show eligible on the same 7-day
      cadence as an airing show (keyed on the already-cached
      `seasons.airDate`, so it costs no extra provider calls to evaluate),
      instead of waiting out the ~5-month TMDB-compliance clock — caught a
      real gap verifying this on dev.rwnd.tv's own data: the first version
      of that clause only matched a season with a future air date, missing
      The Pitt's actual shape (a stub season with episodes but no air date
      at all yet), so the clause now matches null-or-future the same way
      `refreshOneShow`'s own "upcoming" definition does. Also fixed
      a related defect surfaced by the same code path: `airedEpisodeCount`
      was previously stamped as the full `episodeCount` for any season
      that wasn't the one resolved, so an announced future season
      (Professor T season 4 itself, before this fix) could read as fully
      aired on the show page; it's now computed per resolved season from
      real episode air dates, falling back to the full count only for a
      season that's genuinely in the past and wasn't resolved.\
      Blast radius measured against the reference instance (488 shows)
      before implementing: only 8 shows had a stub season outranking a
      real one, 3 seasons library-wide had episodes with no air date, and
      7 had a future air date, so this adds roughly one extra `getSeason`
      call per affected show per daily pass, not a sweep over the whole
      library.

## Movies

- [x] **Bring Movies up to parity with TV Shows, where appropriate — Phase 1** (2026-08-23 15:05 added, done 2026-08-23)\
      Done: a per-movie page (`/movies/:slug`), gallery tiles now link
      to it, Watched/"+"/refresh-metadata actions, a TMDB rating badge +
      link, and Dashboard search + History linking to it instead of
      logging a watch inline. Design pass settled up front: no Drop
      action (`dropped_shows` stays a non-polymorphic FK to `shows.id`
      — Trakt's own drop concept is shows-only) and no spoiler
      protection/On Deck/Up Next (no episodes to spoil or step
      through). The Watched/unwatch UI deliberately mirrors
      `EpisodeCard.tsx`, not the show page's bulk actions — a movie is
      one thing with N plays, same as an episode, not a
      show/season/episode tree — so removing a watch opens the existing
      `UnwatchConfirmDialog` (tick individual plays) rather than a
      blunt "remove all watches" confirm.\
      Schema: `movies` gained `slug`/`genres`/`vote_average` (migration
      `0009`, same four-step backfill shape as the shows slug migration
      `0004`), landed now rather than deferred to the gallery-filters
      phase because the detail page itself needed genres/rating for its
      facts line and TMDB badge. `findStaleMovies` (metadata refresher)
      got the same "never populated" backfill clauses `findStaleShows`
      already had, so existing movies didn't sit with empty genres for
      up to ~5 months waiting on the compliance clock — the exact gap
      class the shows version was caught having on 2026-08-19.\
      API: new `POST /library/movies/resolve`, `GET`/`POST refresh`,
      and `GET`/`DELETE .../plays` routes, modelled directly on their
      show/episode equivalents. Renamed four schemas that were really
      media-agnostic already (`episodeWatchesSchema` →
      `watchesSchema`, etc.) rather than duplicating them, since
      `UnwatchConfirmDialog` is now genuinely shared between the season
      and movie pages.\
      Verified live on dev.rwnd.tv: migration ran clean against the
      real ~560-movie library with unique backfilled slugs, the
      backfill clauses picked up genres/ratings via the automatic
      startup sweep, and every UI flow (watch/rewatch/partial-
      unwatch/refresh/search/history) checked out against real data.\
      Gallery filter/sort parity (genre, release-year, rating,
      watched-year) is deliberately Phase 2, tracked separately in
      `docs/TODO.md` — pure frontend now, since this phase's migration
      already added the columns it needs.

- [x] **Movies gallery filter/sort parity — Phase 2** (2026-08-23 22:15 added, done 2026-08-23)\
      Done: the Movies gallery now has the same filter panel and
      directional sort options the Shows gallery already had — genre
      include/exclude, a release-year range, a TMDB rating range +
      rating sorts, and a watched-year range + Unknown toggle. Pure
      frontend plus a small `GET /library/movies` response widening
      (`genres`/`voteAverage`, mirroring `slug`'s addition in Phase 1) —
      `library-filter.ts`'s helpers were already generic over both
      media types via structural typing, confirmed by reading the file
      in full before starting. No Status filter (movies have no status
      column — that's a series concept) and no Dropped filter (Phase 1
      gave movies no Drop action at all, so nothing to filter by).\
      Converted all four existing sorts (`lastWatched`/`title`/`year`/
      `timesWatched`) to directional pairs to match Shows' convention
      and added a Rating sort, landing on Shows' same ten-option shape
      (progress swapped for times-watched, since a movie has no
      episode-progress fraction). Incidentally fixed the sort-label
      casing inconsistency between `shows.*` and `movies.*` an earlier
      locale audit flagged — `movies.*` now copies Shows' Title Case +
      parenthetical wording instead of its own sentence-case one.\
      Verified live on dev.rwnd.tv: every filter section renders with
      real data (17 genres, a 1941-2026 release range, a 3.8-10.0
      rating range, a 2014-2026 watched range), a genre include
      narrowed the grid to exactly the matching titles, and the new
      rating sort ordered highly-rated titles (The Godfather, Spirited
      Away, The Dark Knight) first.

- [x] **Movies calendar feed, with region-aware release dates** (2026-09-04
      added, done 2026-09-05)\
      The Movies feed deferred when the History/TV Shows feeds shipped
      (see "Calendar of upcoming episodes" above) — one event per movie
      release date, for movies you're following (recently watched, or
      on a watchlist), mirroring the TV Shows feed's own settings
      (`futureOnly`/`includeAllWatched`) minus `includeDropped` (dropping
      is a shows-only concept). Needed real new infrastructure first:
      `movies.releaseDate` (TMDB's primary date, previously fetched only
      to derive `year` and then discarded) and `movies.releaseDates`
      (a per-region map, `{ "GB": "2026-03-12", ... }`, reduced at write
      time to the earliest theatrical release per region, or the
      earliest of any type if that region has no theatrical entry) —
      `TmdbProvider.getMovie` now requests
      `append_to_response=release_dates` on its existing call rather
      than a second request; TVDB
      reports neither field, the same way it already reports no
      `voteAverage`.\
      `apps/api/src/lib/release-date.ts` resolves which date a given
      user should see — their own region (derived from `users.locale`
      via `Intl.Locale`) where TMDB has one, else the primary date —
      with a SQL form (`releaseDateExpr`, used by the feed query's
      `WHERE`/`ORDER BY`/`SELECT` so `futureOnly` and the feed's event
      cap both apply to the actually-resolved date) and a JS form (used
      by the movie detail route), verified to agree against the same
      fixtures. `findStaleMovies` gained a 7-day near-release refresh
      tier (extending backwards from today too, not just forwards,
      since a laggard region's date is often announced only after the
      primary release already happened) plus an `isNull(releaseDates)`
      backfill clause — capped per pass (`MOVIE_REFRESH_PER_PASS`) so
      the one-time backfill wave doesn't try to refresh an entire
      library in a single run, the same shape as the episode backfills
      already used for this reason.\
      The movie detail page now shows the resolved release date with a
      country flag next to it — real SVGs from the `flag-icons` package
      (MIT licensed, self-hosted, no CDN calls), not a Unicode flag-emoji
      sequence: Windows ships no flag glyphs in its emoji font at all, a
      deliberate Microsoft omission, so an emoji-based flag rendered as
      bare letters there on first live check. The year moved from the
      fact line up next to the title (matching size, muted colour) so
      it isn't lost when the fact line's first slot is the release date
      instead; the redundant "Watched YYYY" line was also dropped from
      the page, since the movie's own History section already lists
      every individual watch.\
      Also fixed along the way: `en-GB`'s History feed settings said
      "movie(s)" instead of "film(s)" (an existing wording drift, per
      this project's "Films" convention for en-GB), and a latent bug in
      the calendar-feed `PATCH` route — a body of only-inapplicable keys
      would have hit Postgres with an empty `SET` clause (a genuine SQL
      syntax error, confirmed against the installed `drizzle-orm`
      version) instead of the no-op `updateCalendarFeedRequestSchema`'s
      own doc comment already promised.\
      Verified live on dev.rwnd.tv against real TMDB data: a UK-locale
      account saw `Avengers: Doomsday`'s actual GB theatrical date with
      a real flag rendered next to it (both on the movie page and in
      the subscribed feed, `DTSTART` matching exactly), a throwaway
      US-locale account resolved the same movie to its US date instead,
      and the feed correctly picked up already-watchlisted movies,
      respected spoiler protection, and responded to `futureOnly` being
      toggled off.

- [x] **In-app calendar UI consuming the webcal feeds** (2026-09-04 added,
      done 2026-09-06)\
      The deferred second half of "Calendar of upcoming episodes" above —
      a `/calendar` page rendering the same event data the History/TV
      Shows/Movies webcal feeds produce, natively in the app rather than
      requiring an external calendar client. Scoped with James beforehand
      as one merged timeline (past watches above today, upcoming
      episodes/releases below — not three tabs mirroring the three feed
      types), with two togglable layouts, Agenda (a day-grouped list,
      default) and Month (a real `<table>` grid, genuinely new UI
      territory in this codebase).\
      Backend: `apps/api/src/calendar/build.ts`'s three existing
      `.ics`-feed builders were widened (a superset return type,
      structurally still assignable to `IcsEvent`) rather than forked, so
      the runtime-fallback/overlap-clamp/region-resolution/spoiler logic
      they already got right has exactly one home; a new
      `buildCalendarTimeline` reuses them with real date-range filtering
      (previously absent — the `.ics` path only ever had `ORDER BY` +
      `LIMIT`) behind a new session-authenticated `GET /calendar-events`
      route, deliberately not gated on `ENCRYPTION_KEY`/
      `calendarFeedsAvailable` (that flag exists only for the feeds'
      re-copyable token, which this JSON endpoint never issues). The
      36-test `.ics` regression suite in `calendar.test.ts` needed zero
      edits through the whole refactor — the actual proof the widening was
      behaviour-preserving — and 10 new tests were added alongside it for
      the new endpoint.\
      Spoiler handling deliberately diverges from the `.ics` feed's
      omit-outright approach (iCalendar has no reveal mechanism): the API
      always sends the real episode title/overview plus a `spoilerHidden`
      flag, and the frontend substitutes a generic "Episode N" label with
      a click-to-reveal control, following `EpisodeCard.tsx`'s existing
      compact-tile precedent rather than `SpoilerGuard.tsx`'s blur (a
      design correction mid-build: blur was initially assumed to have an
      accessibility problem `SpoilerGuard` doesn't actually have — the
      real reason to match `EpisodeCard` instead is the same
      layout-space constraint it already solved).\
      Frontend: `CalendarPage.tsx` (routing, sidebar entry, one
      `useQuery` per visible window with `keepPreviousData` rather than
      `useInfiniteQuery`, since each window's payload is small and bounded
      by construction), `CalendarAgenda.tsx`, `CalendarMonthGrid.tsx`
      (a fixed 6×7 grid regardless of week count, a locale-aware
      Monday/Sunday first-day-of-week split for `en-GB`/`en-US`), and
      `CalendarEventTile.tsx`, all new. Full local integration/component
      suite green (888 tests across the whole workspace), deployed to
      dev.rwnd.tv; James doing his own live click-through as a follow-up
      rather than a Claude-driven one this time (dev.rwnd.tv's
      registration is invite-only and the Demo/Test account credentials
      aren't held by the assistant, so a throwaway-account live pass
      wasn't practical this session).

## Landing page & branding

- [x] **Link the header mark/wordmark to the site's base URL** (2026-08-23 14:40 added, done 2026-08-23)\
      Done: `Layout.tsx`'s mark + wordmark are now wrapped in a React
      Router `Link to="/"` rather than plain elements. Settled the open
      question in the original TODO in favour of an in-app route, not a
      real anchor to the instance origin — `Layout` only renders behind
      `ProtectedRoute`, so a logged-in viewer clicking it always wants
      `/`, which `App.tsx` already redirects to `/dashboard`; no need to
      hardcode `https://rwnd.tv`/`https://dev.rwnd.tv` per environment.
      Verified live on dev.rwnd.tv: clicking the mark/wordmark from
      another page (History) lands on the Dashboard, header layout
      otherwise unchanged.

- [x] **Build a real landing page for logged-out visitors** (2026-08-23 14:40 added, done 2026-08-28) — M3\
      Done: new `LandingPage.tsx` route at `/`, ahead of
      `ProtectedRoute` — signed-in visitors and instances still needing
      setup redirect through unchanged (`/dashboard`, `/setup`). Hero, a
      milestone status strip, feature highlights, a self-host
      quick-start block, a screenshot gallery, the M1/M2/M3 roadmap
      section, an FAQ and a footer with GitHub/docs/ADR/LICENSE links.
      Sign-in/create-account CTAs gate on `canRegister` (same
      `registrationMode`/`emailConfigured` check as `LoginPage`'s
      register prompt) — the FAQ's "do I have to self-host it?" answer
      now does too (`aOpen`/`aClosed` variants), after catching that it
      unconditionally claimed the public instance was open for sign-ups
      regardless of actual registration state.\
      Screenshots are locale- _and_ theme-aware — `Shot` picks
      `{name}-{locale}-{theme}.webp` from `i18n.language` (same
      `detectedLocale` pattern as `RegisterPage`/`SetupPage`) and CSS
      media-query selectors, since a signed-out visitor has no stored
      theme preference. 24 screenshots (6 pages × en-GB/en-US ×
      dark/light) resized to 1600px and converted PNG→WebP (~93%
      smaller, 51MB→3.4MB) — reviewed for redaction leaks and
      locale/theme consistency before wiring in.\
      Fact-checked every copy claim and link against the real repo and
      running instances before shipping: fixed a stale "seven sort
      orders" figure (actual is twelve — six fields × asc/desc), an
      overstated "a TMDB API key" requirement (`.env.example` actually
      needs TMDB _or_ TheTVDB), and a season-page alt text claiming a
      per-episode star rating that wasn't visible in that capture. All
      GitHub/raw.githubusercontent.com links verified live.\
      Verified signed-out on both dev.rwnd.tv and the real rwnd.tv:
      correct registration-state branching on each (dev open, prod
      closed), no console errors, `pnpm lint`/`typecheck`/
      `format:check`/`build` clean throughout. Both instances promoted
      to the shipping commit (dev rebuilt from source, prod pinned to
      the new GHCR digest, revision label verified against the commit
      SHA before promoting).

- [x] **Add M5 to the landing page's status section** (2026-09-17 added,
      done 2026-09-21) — M5\
      Written as done rather than in-progress, at James's call: M5's
      milestone-wide code and security review was scheduled for the same
      evening, and he didn't want the page updated twice in short
      succession. `MILESTONES` (`LandingPage.tsx`) gained `{ key: 'm5',
      status: 'done' }`; `landing.status.m5`/`landing.strip.m5` added in
      both `en-GB`/`en-US` `common.json`, four bullets each mapping to one
      of M5's four ROADMAP sub-groups; `landing.status.body`'s "first four
      milestones" became "first five".\
      A 5th milestone exposed a real bug in the status grid, not just a
      copy gap: `lg:grid-cols-4` now wraps to a second row, and the
      existing `i > 0` border-l / `first:pl-0` padding logic (plus a flat
      `lg:gap-y-0`) was written assuming exactly one row. Fixed by keying
      the border/padding off `i % 4 === 0` (row-start, not array-start)
      instead of `i > 0`, and dropping the `lg:gap-y-0` override so the
      wrapped row gets the same vertical gap the stacked mobile layout
      already had. Confirmed live: M5 lands in row 2 with no stray
      left-border and correct spacing above it, and the top proof strip
      (`MILESTONES.filter(status === 'done')`) now also shows "M5 · done"
      automatically, with no separate change needed there.

- [x] **Configurable or optional landing page for self-hosted instances** (2026-09-17 added, status strip count corrected 2026-09-22, scoped into M6 2026-09-22, done 2026-09-23)

      `LandingPage.tsx` (route `/`) is deliberately rwnd.tv's own marketing
      page — the self-host CTA, GitHub/vision.md links, the milestone
      status strip, all specific to this project's own identity and
      positioning (see CLAUDE.md's "Public-facing design surfaces"
      section). James, 2026-09-17: right for rwnd.tv itself, but a
      self-hoster running their own instance might want to skip the
      marketing content and land straight on sign-in.

      Decided 2026-09-22 as part of M6 scoping, over the admin-authored-copy
      alternative (a materially bigger feature, touching ~112 existing
      `landing.*` i18n keys, for a "skip the marketing page" ask): a new
      `landingMode: 'marketing' | 'login'` enum field on `instance_settings`,
      same public/admin-editable pattern as `registrationMode` (public
      schema, `instanceSettingsSchema`, since the anonymous visitor at `/`
      has to read it before login), defaulting to `'marketing'` so rwnd.tv's
      own instances are unaffected.

      Shipped: `packages/db/src/schema.ts`'s `landingModeEnum` +
      `instance_settings.landing_mode` column (migration
      `0046_add_instance_landing_mode.sql`); the shared `landingModeSchema`;
      `serializeSettings`'s three spots in `apps/api/src/routes/settings.ts`
      (`DEFAULT_SETTINGS`, the row-narrowing param type, the return object)
      all updated together, the same "easy to miss one" risk the original
      scoping note called out; a new radio group in
      `InstanceSettingsPanel.tsx` following `registrationMode`'s exactly;
      and `LandingPage.tsx` redirecting to `/login` when `landingMode` is
      `'login'`, ordered after the existing setup-required and logged-in
      redirects. Fixed the pre-existing bug the M6 plan flagged in passing:
      `usePublicSettings()`'s `isLoading` wasn't in the page's loading gate,
      so a `'login'` instance would have flashed the marketing page on every
      cold load before redirecting — `settingsLoading` is now part of that
      gate. If the settings fetch itself fails, the page falls back to the
      marketing page rather than blocking, the safe default.

      Full API test coverage (default value, PATCH round-trip through both
      the PATCH response and a public GET, rejecting a value outside the
      enum) and a new `LandingPage.test.tsx` (both modes, the loading-gate
      flash regression, setup/auth taking priority over `landingMode`, and
      the fetch-failure fallback). Verified live on dev.rwnd.tv: switching
      to the sign-in page redirects `/` to `/login` with no marketing-page
      flash on a hard reload, switching back restores the marketing page.

## Localization

- [x] **Drop fr-FR** (2026-08-23 done)\
      Done: removed the `fr-FR` locale entirely — `SUPPORTED_LOCALES`,
      `i18n/index.ts`'s registered resources, and the
      `apps/web/src/i18n/locales/fr-FR/` directory. Traced its origin
      first: no ADR, no `docs/vision.md` rationale, nothing in the M1
      commit message either — a past session added it unilaterally,
      almost certainly just to prove the i18n plumbing worked with more
      than one locale, not because anyone asked for it or could check
      it. James confirmed he didn't choose it, and it had never been
      verified by a French speaker. Rather than carry an unverified
      translation indefinitely, dropped it until there's someone who
      can actually check a French locale. No DB migration needed — dev's
      only user/instance-settings row was already `en-GB`, and the
      `locale` column has no DB-level enum constraint. Reworded two
      comments that had cited `fr-FR` as their reasoning rather than
      removing the behaviour they described: `foldForSearch`'s
      accent-insensitivity is still useful for any title with
      diacritics regardless of UI locale, and `parseDateTimeInput`'s
      day-month-year assumption still holds for `en-GB` alone.
      Verified live on dev.rwnd.tv: Settings' language picker showed
      only `en-GB`, no console errors, everything still rendered
      correctly.

- [x] **Add en-US locale, rewrite en-GB's Movie → Film wording** (2026-08-23 23:10 added, done 2026-08-23)\
      Done: `en-US` shipped alongside a rewrite of `en-GB`'s Movie
      wording to Film. Came out of the movies-parity work — a casual
      "Film" vs "Movie" question turned into a full audit of
      `en-GB/common.json`, which surfaced that the file was already
      written in near-total American vocabulary throughout, so a naive
      `en-US` copy would barely have differed. Confirmed the actual
      word choices with James (a native British English speaker) word
      by word, rather than assuming from a generic UK/US style guide —
      that guide had already gotten one word wrong (see below).
      Verdict: **Season** stays "Season" (modern globally-released
      shows are called that in British usage too — only older
      British-produced shows like _Blackadder_ commonly say "Series"),
      **TV Show** stays "TV Show" ("TV Programme" is understood but
      old-fashioned), and **Movie → Film** was the one real change
      ("Film" is the preferred word, though "Movie" is fine
      informally) — ~15 keys (`nav.movies`, `search.placeholder`, the
      `movies.*`/`movieDetail.*` blocks), not the ~48 originally
      estimated.\
      `en-GB` and `en-US` landed in the same commit rather than staged
      — no benefit to sequencing once both are written correctly, and
      staging would have left a window where the only English locale
      said "Film" with no American option. `en-US` is a near-copy of
      `en-GB` as it read before this rewrite (Movie/Movies throughout)
      plus the 4 genuine spelling words (`Cancelled`→`Canceled`,
      `labelled`→`labeled`, `authorise`→`authorize`), wired into
      `SUPPORTED_LOCALES` (`packages/shared/src/schemas/common.ts`),
      `i18n/index.ts`, and the Settings language picker (already
      generic over `SUPPORTED_LOCALES`, no changes needed there).\
      Also fixed `parseDateTimeInput`'s 12-hour-clock bug before
      shipping a 12-hour locale: it had no `dayPeriod` handling, so a
      typed "5:30 PM" silently parsed as 05:30 with no error. Now
      derives the locale's own AM/PM strings via two reference times
      (not hardcoded English text) and resolves the typed hour against
      whichever marker appears in the text — returns null (rather than
      guessing) if neither is found. Verified with a standalone script
      that the fix round-trips correctly across all 24 hours for both
      `en-GB` and `en-US`, and correctly rejects ambiguous input.\
      Verified live on dev.rwnd.tv: switching the account language
      between `en-GB` and `en-US` actually re-renders the UI (Films ↔
      Movies, sidebar and page heading both), no console errors either
      way. Along the way, confirmed a form-automation gotcha isn't an
      app bug: setting a `<select>`'s value via a testing tool's direct
      DOM write doesn't fire the event React's controlled input relies
      on, so the change silently doesn't persist — a genuine
      keyboard-driven interaction works correctly. Not a rwnd.tv issue,
      but worth remembering next time a Settings toggle "doesn't save"
      under automation.\
      Remaining, split into its own TODO: seeding a new account's
      locale from the browser's detected language instead of always
      `en-GB` — see `docs/TODO.md`.

- [x] **Seed a new account's locale from the browser, not always en-GB** (2026-08-23 23:10 added, done 2026-08-24)\
      Done: `RegisterPage.tsx`/`SetupPage.tsx` now send `i18n.language`
      (already exact-matched against `SUPPORTED_LOCALES` by
      `i18next-browser-languagedetector`, falling back otherwise) as an
      optional `locale` field on `POST /register`/`POST /setup`
      (`registerRequestSchema`/`setupRequestSchema`), which the routes
      write onto the new `users` row when present. James also asked to
      change the fallback itself from `en-GB` to `en-US` while doing
      this — applied consistently everywhere a locale "default" existed:
      the `users.locale` and `instance_settings.default_locale` column
      defaults (migration `0010_even_nick_fury.sql`, column defaults
      only — doesn't touch existing rows/instances), `i18next`'s
      `fallbackLng`, `settings.ts`'s `DEFAULT_SETTINGS.defaultLocale`,
      and `refresh.ts`'s in-code fallback. Deliberately did _not_ touch
      the many per-component `user?.locale ?? 'en-GB'` date-formatting
      fallbacks scattered across detail pages — those only matter while
      `useAuth()`'s user is still loading, not a real "default," and
      touching a dozen unrelated files wasn't part of what was asked.\
      Verified live on dev.rwnd.tv: temporarily opened registration,
      registered a throwaway account, and confirmed it correctly seeded
      `en-GB` (this machine's actual browser language, a supported
      locale) rather than the new `en-US` default — proving detection
      is still preferred over the default when there's a real match.
      Confirmed the default itself separately via `psql` against the
      dev DB (`users.locale`/`instance_settings.default_locale` both
      show `'en-US'::text`), since a browser already reporting a
      supported locale can never exercise the fallback path itself.
      Cleaned up afterward: deleted the throwaway account and restored
      registration to `Closed`.

- [x] **Landing page locale gets stuck on first-detected language** (2026-08-30 14:28 added, done 2026-09-01)\
      Done: added an explicit `detection` config to
      `apps/web/src/i18n/index.ts` (`order: ['navigator', 'htmlTag']`,
      `caches: []`) so `i18next-browser-languagedetector` always
      re-derives from the browser's current language on each load
      instead of pinning to whatever it first cached into
      `localStorage['i18nextLng']`. No in-app language switcher exists
      yet, so nothing depended on the cached value. Verified live on
      dev.rwnd.tv: manually forced a stale `i18nextLng` value in
      `localStorage` that disagreed with the live browser language
      (`navigator.language`), reloaded, and confirmed the app resolved
      to the browser's actual language rather than the stale cached one
      (`document.documentElement.lang` matched `navigator.language`).

## Metadata & matching

- [x] **Multi-provider metadata (tmdb/imdb/tvdb)** (2026-08-11 22:20 added, done 2026-08-24) — M2\
      Done, as six sequential PRs — see `[ADR 0006](adr/0006-multi-provider-metadata.md)`
      for the full design and reasoning, only summarised here. `MetadataProvider.source`
      and every hardcoded `source: 'tmdb'` query (routes, the Trakt import
      matcher, the metadata refresher) widened to a real
      `MetadataProviderSource` type (`'tmdb' | 'tvdb'`, excluding the
      id-only `imdb`/`trakt` namespaces). The real bug behind the Formula 1
      anecdote — a Trakt item with no `tmdb` id gave up immediately even
      when Trakt had handed over a usable `imdb`/`tvdb` id — is fixed via a
      new `MetadataProvider.findByExternalId` (TMDB's `/find` endpoint);
      **does not fix Formula 1 itself**, which TMDB has no entry for under
      any id — the fallback fixes the general stale/missing-id case, not
      that specific title. `METADATA_PROVIDER` env var removed —
      which providers exist is now derived from which credentials are
      configured. New instance-settings `metadataProviderPriority`
      (admin-configurable, read-only UI for now — only one provider has
      ever existed to order) governs fallback order for the background
      refresher and the manual "refresh metadata" buttons (already built
      before this work, just made provider-aware rather than TMDB-only).
      New `shows.metadataSource`/`movies.metadataSource` columns record
      which provider actually wrote a row's cached fields, surfaced as a
      "Metadata: TMDB" indicator on both detail pages next to (not
      replacing) the existing TMDB rating badge. Backups deliberately left
      untouched — still keyed by a bare `tmdbId`, with the future
      `formatVersion: 2` shape recorded in the ADR rather than built now,
      since nothing this work introduces creates an entity backups can't
      already represent.\
      Verified live on dev.rwnd.tv at every stage: a real Trakt
      re-import's unmatched-item count and composition held identical
      before/after the import-matching fix (372 items, same reasons),
      NASA's failure message changed to confirm the new fallback path
      actually ran (`"tried tmdb, imdb and tvdb ids"`), the app booted
      cleanly with `METADATA_PROVIDER` gone, the priority migration
      backfilled the existing instance to `{tmdb}`, the metadata-source
      migration backfilled all 481 shows and 563 movies to `'tmdb'` with
      nothing left null, and the indicator + re-gated refresh buttons both
      render and work correctly on real show/movie pages.\
      Not done: the second provider itself (Wikidata/TVDB) — separate,
      still "not yet scheduled" — and the backup format's `tmdbId` ->
      `externalIds[]` migration, deferred until an entity actually exists
      that needs it.

- [x] **Wikidata/TVDB metadata provider alongside TMDB** (2026-08-23 15:36 added, done 2026-08-24)\
      The second provider itself, on top of the plumbing above. A real
      `TvdbProvider` against TheTVDB v4 API (`apps/api/src/providers/tvdb.ts`)
      — JWT auth via `/login`, `/search`, `/movies/{id}/extended`,
      `/series/{id}/extended`, `/series/{id}/episodes/default`,
      `/search/remoteid/{id}` for reverse lookups. Found and fixed a real
      bug along the way: season "aired order" grouping is identified by
      `show.defaultSeasonType` (an id), not the literal string `'default'`
      TVDB's docs suggest — that string is only ever a path-segment alias.
      TVDB deep links + theme-aware attribution logos added to Show/Movie/
      Season/Episode pages, matching TMDB's existing UI conventions; no
      rating shown next to TVDB's link, since TVDB has no metric
      comparable to TMDB's vote average (`score` is a popularity metric,
      not a rating). Settings' provider-priority list gained working
      reorder controls now that there's a second provider to reorder.\
      Wikidata itself not built — TVDB alone covers what the anecdote
      (Formula 1) needed; Wikidata stays a possible future third provider,
      not scheduled.\
      Verified live on dev.rwnd.tv: real TVDB search/detail/season data
      renders correctly on show, movie, season, and episode pages; the
      attribution logo switches correctly with the theme toggle.

- [x] **Cross-provider fallback for Trakt import matching** (2026-08-24 12:15 added, done 2026-08-24)\
      `matchMovie`/`matchShow` (`apps/api/src/import/match.ts`) only ever
      resolved a title against TMDB — even the existing imdb/tvdb
      reverse-lookup fallback (`findByExternalId`) looked _into TMDB_, not
      into TVDB itself. Done: `resolveViaProvider` now walks every
      configured provider in priority order, trying each one's own Trakt
      id first (`ids.tmdb` for TMDB, `ids.tvdb` for TVDB) then its
      imdb/other-provider reverse lookup, before moving to the next
      provider — `findViaAlternateIds` also skips reverse-looking-up a
      provider against its own id source now (asking TVDB to resolve a
      tvdb id was a pointless self-referential call once TVDB could
      actually appear in the loop). `ShowMatch` carries the _winning_
      provider instance alongside its id, reusing `pickRefreshTarget`
      (`apps/api/src/metadata/refresh.ts`) for the already-resolved-
      locally fast path, so `matchEpisode`'s season/episode lookups land
      on whichever provider actually knows the show, not always the
      primary one. `runTraktImport` resolves `orderedProviders()` once
      per job (same convention as the metadata refresher's sweep) and
      threads the array through instead of a single provider.\
      Found and fixed a real bug along the way while live-verifying (not
      part of this TODO item, but caught by the same live re-import used
      to verify it): `TvdbProvider`'s season-type matching filtered on a
      literal type string (`'default'`) that doesn't exist in TVDB's
      actual data — the real "aired order" grouping is identified by
      _id_ (`show.defaultSeasonType`), not that string, which is only
      ever a path-segment alias on the episodes endpoint. This was
      silently leaving a TVDB-refreshed show's season list unwritten.\
      Verified live on dev.rwnd.tv: re-running a full Trakt re-import
      (11,279 items) dropped unmatched items from 372 to 5 — every
      remaining failure is a narrow per-episode numbering mismatch
      (mostly season-0 specials, one two-parter finale) inside an
      already-resolved show, not a show/movie the importer couldn't find
      at all.

- [x] **`seasons.airedEpisodeCount` can be wrong for the currently-airing season** (2026-08-25 15:39 added, done 2026-08-26)\
      Found live: Silo's Season 3 row had `aired_episode_count = 10`
      (i.e. "fully aired") while Episode 10 itself actually airs
      2026-09-03 — still in the future. Confirmed directly against TMDB
      (`GET /tv/125988`): Season 4 is an announced-but-empty placeholder
      (`episode_count: 0`, `air_date: null`), which `refreshOneShow`
      (`apps/api/src/metadata/refresh.ts`) picked as `latestSeasonNumber`
      via `Math.max` over season numbers — Season 3 (the season actually
      still airing, confirmed via `GET /tv/125988/season/3` showing
      episode 9 airing 2026-08-27 and episode 10 airing 2026-09-03, both
      still in the future as of 2026-08-26) then fell into the "must be
      fully aired" branch instead. Fix: `latestSeasonNumber` is now
      computed only over seasons with `episodeCount > 0`, so an
      unpopulated future placeholder season can no longer be mistaken
      for the real latest one. Added a regression test reproducing the
      exact shape (a real season plus an empty placeholder one season
      number higher) to `apps/api/src/test/metadata-refresh.test.ts`.

- [x] **Per-episode data is never resolved proactively — only as a side effect of specific actions** (2026-08-25 15:42 added, done 2026-08-26)\
      Fix: `refreshOneShow`'s (`apps/api/src/metadata/refresh.ts`)
      extra per-episode fetch for a still-airing show's latest season
      now goes through `resolveSeason()` (`apps/api/src/lib/media.ts`)
      instead of calling `provider.getSeason()` directly — the same
      change the `airedEpisodeCount` fix above already suggested. The
      `airedEpisodeCount` count itself is computed from
      `resolveSeason`'s return value (the same rows just persisted into
      `episodes`), rather than from the raw provider response, so the
      one extra fetch the sweep already made now does double duty.\
      Scope kept deliberately narrow, per the item's own "needs a design
      pass" caveat: only the currently-airing season of an airing show
      gets resolved this way, on the sweep's existing cadence — no
      change to older/finished seasons, which stay lazy (resolved only
      on a "Mark watched" action, Continue Watching/Upcoming lookup, or
      Trakt import, as before).\
      Added a regression test asserting real `episodes` rows land in
      the database after a sweep, not just a season-level count
      (`apps/api/src/test/metadata-refresh.test.ts`); also fixed a
      latent bug in that file's `tmdbSeasonResponse` test helper, which
      hardcoded `season_number: 1` in every episode regardless of which
      season was actually requested — harmless before this change (the
      season-number field was never read), but silently broke two
      existing tests once the aired-count computation started depending
      on episodes actually landing in the right season.

- [x] **IMDb deep link on show/movie/episode pages** (2026-09-01 13:35
      added, M4; done 2026-09-01)\
      Scoped out in chat first: IMDb's own linking policy
      (imdb.com/pressroom/brand-guidelines, help.imdb.com) forbids using
      their logo/trademark as a link's clickable element without written
      permission — the opposite of TMDB's/TVDB's terms, which _require_
      their logos — so this renders as a plain text "IMDb" link, not a
      logo, on `MovieDetailPage.tsx`/`ShowDetailPage.tsx`/
      `EpisodeDetailPage.tsx` (no Season page equivalent — IMDb has no
      season-level page). Extended to episodes during scoping, beyond the
      original show/movie-only TODO text.\
      Provider layer: `TmdbProvider.getMovie` reads the `imdb_id` field
      TMDB's `/movie/{id}` already returns at the top level, no extra
      request; `getShow`/`getEpisode` add
      `append_to_response=external_ids` to get one (`/tv/{id}` has no
      top-level `imdb_id`, verified live) — `getSeason` still never
      populates a per-episode id, TMDB's season endpoint carries none at
      all, confirmed live even with `append_to_response`.
      `TvdbProvider` returns `imdbId: null` everywhere (mapping its
      `remoteIds` field is a separate, deliberately out-of-scope TODO
      item) — `ProviderMovie`/`ProviderShow`/`ProviderEpisode.imdbId` is
      required, not optional, so every provider implementation (including
      every hand-written test fake) had to say so explicitly.\
      Writes: `resolveMovie`/`resolveShow`/`resolveEpisode`
      (`apps/api/src/lib/media.ts`) write a second `external_ids` row via
      a new shared `upsertExternalId` helper when a fetch turns up an
      imdb id; `refreshOneShow`/`refreshOneMovie`
      (`apps/api/src/metadata/refresh.ts`) _correct_ an existing one
      (`onConflictDoUpdate`, not `onConflictDoNothing`) since most
      pre-existing `imdb` rows came from Trakt/Plex, a lower-quality
      source than TMDB. Deliberately no new "never populated" clause on
      `findStaleShows`/`findStaleMovies` despite that file's own
      convention — at 483/494 shows and 563/580 movies already covered on
      the reference instance, a recurring clause would just re-match the
      same handful of genuinely-id-less rows forever; they self-heal via
      the existing ~5-month compliance sweep or the manual refresh
      button instead. See `docs/adr/0006-multi-provider-metadata.md`'s
      and `docs/adr/0005-metadata-refresh.md`'s own dated updates for the
      full reasoning.\
      Episodes were the hard part: TMDB has no bulk per-episode id
      endpoint (confirmed live — a season's episode list carries no
      external ids under any request shape), and 4,703 of 13,378 episodes
      on the reference instance had no id at launch. Solved with a new
      `episodes.imdb_checked_at` column (migration `0028`) plus
      `apps/api/src/lib/episode-imdb.ts`'s `resolveEpisodeImdbId`: a
      negative cache (skip re-asking for 30 days once checked and empty)
      and the self-termination signal a new bounded backfill pass
      (`backfillEpisodeImdbIds`, folded into the existing scheduled
      metadata-refresh sweep, not a standalone script — the only
      mechanism in this codebase that reaches every self-hosted instance,
      not just this one) needs to know it's drained the backlog. A new
      dedicated route,
      `GET .../seasons/{n}/episodes/{n}/imdb`
      (`apps/api/src/routes/library/seasons.ts`), serves
      `EpisodeDetailPage.tsx`'s own independent, non-blocking query
      rather than folding into the season payload — TMDB's season
      endpoint has no per-episode ids, so that would mean up to ~25
      provider calls per season page view. Works for an episode with no
      local `episodes` row too (an unwatched show), just without
      persisting the result — this deliberately doesn't start
      materializing rows for shows nobody's watching.\
      Verified: 21 new/updated unit tests across
      `apps/api/src/providers/tmdb.test.ts` (append_to_response
      assertions, `""`/malformed-id normalization),
      `apps/api/src/providers/tvdb.test.ts` (updated exact-match
      fixtures), `apps/api/src/test/library.test.ts` (tvdbId-independence
      tests extended, 6 new episode-imdb-route tests covering the cache
      hit/miss/negative-cache/failure/no-local-row/out-of-range cases),
      and a new `apps/web/src/lib/imdb.test.ts` pinning the trailing
      slash IMDb's own linking guidance asks for. Full repo
      typecheck/lint/format:check clean; 287 pre-existing API tests still
      passing alongside the new ones (local WSL Postgres, migration
      `0028` applied first).

- [x] **TVDB `remoteIds` → `imdb` id mapping** (2026-09-01 added, done 2026-09-01)\
      Done: `TvdbProvider` (`apps/api/src/providers/tvdb.ts`) now parses
      TVDB's `remoteIds` array (an entry with `sourceName: "IMDB"`) into
      `imdbId` on `getMovie`/`getShow`, for free — both already fetch the
      `/extended` record `remoteIds` lives on, no new request. Confirmed
      live against the real API first (`short: 'true'`, used on every
      `/extended` call in this file, does NOT strip `remoteIds` — same
      field, same content, with or without it; checked movie, series, and
      episode extended records). Episode-level lookup (`getEpisode`) needed
      a genuinely new request, since the episode-list endpoint it already
      calls (`/series/{id}/episodes/default`) carries no `remoteIds` at
      all, only the per-episode `/episodes/{id}/extended` record does — a
      second, best-effort call (`episodeImdbId()`, try/catch degrades to
      `null` rather than failing episode resolution), the same "one extra
      provider call per episode" cost `episode-imdb.ts` already accepts for
      TMDB's own per-episode lookup. `getSeason`'s per-episode entries
      deliberately still return `imdbId: null` — fetching it for every
      episode of a season would mean one extra request per episode on a
      single page view, the same cost TMDB's own season endpoint was
      already avoiding (see `ProviderEpisode.imdbId`'s doc comment,
      `types.ts`).\
      Verified live on dev.rwnd.tv against real TVDB data before writing
      any code (Breaking Bad's real IMDb id `tt0903747` correctly pulled
      out of a real `/series/81189/extended?short=true` response,
      alongside three unrelated remoteIds entries; same for a movie and an
      episode). Then end-to-end through the real UI: temporarily cleared
      Formula 1's existing `imdb` external_ids row (originally set by
      Trakt import, not TVDB) on dev's database, clicked the show's
      "refresh metadata" button, and confirmed the exact same id
      (`tt6758316`) was correctly re-derived live from TVDB's own data.
      Also confirmed the reverse (no false positives): NASA: 50 Years of
      Space Exploration and a specific 1950 Formula 1 race episode both
      show no IMDb link, and both were independently confirmed via the
      live TVDB API to genuinely carry no IMDb remoteId — not a bug, TVDB
      just has no cross-reference for either.\
      `docs/TODO.md`'s own callout — episodes under a TVDB-primary show
      that were already marked `imdb_checked_at` (from being viewed while
      TVDB still always returned null) would otherwise sit on that stale
      negative-cache result for up to 30 days before ever re-checking —
      addressed with the targeted reset it called for:
      `UPDATE episodes SET imdb_checked_at = NULL FROM shows WHERE
episodes.show_id = shows.id AND shows.metadata_source = 'tvdb' AND
episodes.imdb_checked_at IS NOT NULL`, run against dev (0 rows — nothing
      had been checked there yet); same command to run against prod once
      this promotes there, where it will actually matter.\
      23 tvdb.test.ts unit tests updated/added (new IMDb-mapping cases for
      movie/show/episode, a best-effort-failure case for the episode
      lookup), all passing; every other test file touching `TvdbProvider`
      uses a hand-built fake satisfying `MetadataProvider` rather than the
      real class, so none needed updating. Full repo lint/typecheck clean.

- [x] **`resolveSeason` never corrects an episode's `firstAired` once set** (2026-09-05 added, done 2026-09-05)\
      `resolveSeason`'s (`apps/api/src/lib/media.ts`) `onConflictDoUpdate`
      previously only touched `overview`, `overviewCheckedAt`, and a
      still-null `runtimeMinutes`; `title` and `firstAired` were write-once
      from the first insert, so a real TMDB/TVDB reschedule was never
      corrected anywhere — invisible on a live season-page view (which
      always fetches fresh), but wrong forever in the cached `episodes`
      table the TV Shows calendar feed, `seasons.airedEpisodeCount`, and Up
      Next's sort order all read directly with no live fetch. Found while
      fixing the between-seasons calendar gap, out of scope for that fix.\
      The hazard the TODO named — a cross-provider-filled `firstAired`
      getting clobbered by the primary provider — turned out not to exist:
      no path ever writes `firstAired` from a fallback provider, only
      `resolveSeason` itself, always from whichever provider it was called
      with. Fixed with `firstAired: coalesce(excluded.first_aired,
      episodes.first_aired)` — newest-known-wins, the opposite direction
      from `runtimeMinutes`' own coalesce, because a date can genuinely
      change where a runtime never does; still refuses to let a provider
      response with no date at all wipe one already on record.\
      Real, narrower risk found instead: the cross-provider *runtime*
      backfill's Gate B (`fillSeasonRuntimesFromFallback`,
      `apps/api/src/metadata/refresh.ts`) compares the local `firstAired`
      against a fallback provider's date to validate a match — a
      correction can now shift that comparison's input between passes.
      Accepted as a narrow edge case (documented in that function's own doc
      comment) rather than guarded against: it needs an unfilled runtime, a
      reschedule, and the two providers being out of sync at exactly the
      right moment, and an already-filled runtime is unaffected regardless
      (Gate B's own candidate set requires `runtimeMinutes IS NULL`).\
      Companion hardening while touching this code: `ProviderEpisode.firstAired`
      mapping (`apps/api/src/providers/tmdb.ts`, `tvdb.ts`) only guarded
      `null`/`undefined`, not an empty string — which would otherwise pass
      through as `firstAired: ''` and fail the Postgres date cast on
      write, a risk made recurring rather than one-shot once the column
      updates on every resolve. Changed `?? null` to `|| null` at all four
      mapping sites. `title` and `resolveEpisode` (a different function
      with no `onConflictDoUpdate` clause at all) left as explicit
      non-goals — the TODO named `firstAired` specifically, and both are
      separate, larger judgment calls.\
      6 new/updated tests: two in `metadata-refresh.test.ts` resolving the
      same season twice via `refreshOneShow` directly (a reschedule
      corrects; a later response with no date doesn't wipe the existing
      one), and one empty-string-normalizes-to-null test per provider per
      method (`getEpisode`/`getSeason`) in `tmdb.test.ts`/`tvdb.test.ts`.
      Full local suite green (843 tests, 61 files) before and after.

- [x] **Reverse-lookup fallback for shows with no stored TVDB id** (2026-09-05 added, done 2026-09-05)\
      The cross-provider episode-runtime backfill
      (`fillSeasonRuntimesFromFallback`/`backfillEpisodeRuntimes`/
      `backfillShowEpisodeRuntimes`, `apps/api/src/metadata/refresh.ts`)
      could only try a fallback provider a show already had a stored
      `external_ids` row for — Blade Runner 2099
      (`metadata_source: 'tmdb'`, no `tvdb` id) was a live example on the
      reference instance. Turned out to be a real infinite-retry bug, not
      just a missed optimization: the no-fallback branch performed no
      write at all, so the affected episodes stayed
      `runtimeMinutes IS NULL AND runtimeCheckedAt IS NULL` and were
      re-selected by `findSeasonsNeedingRuntimeBackfill`'s
      `ORDER BY show_id, season_number LIMIT 50` every single pass,
      forever — with enough such shows this would deterministically starve
      the drain for every other show, since stuck seasons always sort
      first and always refill the same candidate slots (not triggered
      today, only 1 known affected show, but structural).\
      This exact fix was already considered once and explicitly declined —
      see [ADR 0006](adr/0006-multi-provider-metadata.md)'s own
      "considered and left out" note and its 2026-09-05 follow-up
      reversing that call, now that it's a live case rather than a
      hypothetical and the starvation risk wasn't part of the original
      analysis. New `reverseLookupFallbackTarget` tries the show's stored
      `imdb` id against each remaining configured provider's
      `findByExternalId` — the one id namespace every provider can search
      by, since a show missing its `tvdb` id has nothing to reverse-lookup
      *from* on that side either — and persists a hit immediately so the
      cost is one-time per show, not recurring. A show found by neither
      its own id nor the reverse lookup now gets its episodes marked
      checked, closing the underlying bug regardless of whether the lookup
      itself ever helps. Deliberately reimplemented locally rather than
      reusing `apps/api/src/lib/external-match.ts`'s near-identical
      `findViaAlternateIds`, to avoid a circular import (that file already
      imports `pickRefreshTarget` from `refresh.ts`).\
      6 new/updated tests in `metadata-refresh.test.ts`'s cross-provider
      runtime backfill block: the existing "skips a show with no
      fallback-provider id" test renamed and its assertion flipped
      (`runtimeCheckedAt` now set, not null) now that it specifically
      covers "no imdb id to reverse-lookup by either"; new tests for a
      successful reverse lookup (asserts the runtime fills and the `tvdb`
      id is persisted), a reverse lookup that finds no match, a
      reverse-lookup id already claimed by a different local show (below),
      and the manual-refresh-button path benefiting from the same lookup.\
      **Live verification against dev.rwnd.tv surfaced three real,
      pre-existing bugs in `TvdbProvider.findByExternalId`
      (`apps/api/src/providers/tvdb.ts`)** that this fix's own try/catch
      contained (logged and skipped, never crashed a pass) but that
      undermined it — none were introduced by this change, all three
      predate it and were also reachable via the existing Trakt-import/
      webhook matching path (`apps/api/src/lib/external-match.ts`), just
      never hit until this fix made `findByExternalId` a live, frequently
      -exercised call for the first time:\
      (1) The real API returns `{"data": null}` for a genuine no-match,
      not `data: []` as the code assumed — confirmed live against a real
      show (Battlestar Galactica's imdb id, no TVDB cross-reference at
      all) — a bare `for...of` over that threw "matches is not iterable"
      instead of returning null. Fixed with `?? []`.\
      (2) Some matches carry only a `season` field, with no `series`/
      `episode` alongside it at all — confirmed live against Ghost in the
      Shell: SAC_2045's real imdb id, TVDB's only match a season record
      (`{ season: { seriesId: 73749 } }`). Falling through every existing
      check returned null despite a real, usable `seriesId` being right
      there in the response. Added a `season?: { seriesId: number }`
      field and a matching check.\
      (3) That same live case surfaced a third, subtler bug once (1) and
      (2) were fixed: the discovered id (73749) turned out to already
      belong to a *different* local show (TVDB treats SAC_2045 as a
      season of a broader series this instance had separately imported
      under its own entity) — `upsertExternalId`'s `correct: false` path
      uses an untargeted `onConflictDoNothing()`, which silently no-ops on
      exactly this second-unique-index collision rather than throwing, so
      the persist step silently failed and the same doomed lookup would
      have repeated every pass instead of costing once, the opposite of
      this fix's own stated one-time-cost guarantee. Fixed with an
      explicit pre-check: a discovered id already claimed by a different
      `entityId` is now treated the same as "no match" (skip, don't
      persist, don't retry) rather than attempted.\
      All three confirmed fixed via the same live dev.rwnd.tv path they
      were found on (Battlestar Galactica: no match, marked checked,
      no crash; Ghost in the Shell: SAC_2045 vs. Stand Alone Complex: the
      collision correctly treated as no match, neither show's `external_ids`
      touched). Full local suite green (849 tests, 61 files) before and
      after every round of fixes.

- [x] **Season/episode pages can drift from the runtime (and other fields) a play was actually logged against** (2026-09-11 23:50 added, done 2026-09-17)

      `routes/library/seasons.ts` fetches episode metadata live from the
      provider on every request rather than from the local `episodes`
      table, by design - there's no local row for an unwatched episode at
      all. But once a local row *does* exist (a play, a bulk "Watched", or
      a Trakt import created one), the route never reconciled it against
      the live value it just fetched, so the two could silently drift
      apart as a provider corrected its own data. Found live 2026-09-11:
      TMDB's Severance S1E1 runtime changed from 57 to 59 minutes; the
      page showed 59, the stored `episodes.runtime_minutes` stayed 57, and
      `POST /plays`'s runtime-aware `maxWatchedAt` bound then wrongly
      rejected an otherwise-legitimate "now watching" submission.

      Fixed by reconciling `runtimeMinutes`/`firstAired` back into the
      local row whenever the live fetch disagrees - only when the live
      value is non-null and different, so a live `null` never overwrites a
      real stored value (the same protection `resolveSeason`'s own
      fill-only runtime upsert gives a cross-provider-backfilled value,
      but this *does* correct an already-set-but-stale value, which that
      fill-only policy never would). `title`/`overview` are deliberately
      left alone (locale-dependent, same judgment call `resolveSeason`
      already made). The original TODO's "likely direction" suggested
      reusing `runtime_checked_at` for this - investigated and dropped:
      that column has a narrower, pre-existing meaning (marks episodes the
      cross-provider runtime *backfill job* already tried and gave up on),
      and writing to it here would have silently hidden reconciled
      episodes from that job's own candidate query forever. No column is
      touched for "last reconciled" at all - unlike the IMDb id lookup's
      30-day recheck guard, there's no rate-limiting need since the
      provider call already happens on every page load regardless.
      Flagged `resolveSeason`'s own fill-only-only policy as a separate,
      not-taken-here follow-up (see Metadata & matching in TODO.md).

      Two new tests in `apps/api/src/test/library.test.ts` cover the
      reconciliation and the never-overwrite-with-null guard directly;
      full `apps/api` suite (901+ tests) green; confirmed live on
      dev.rwnd.tv.

- [x] **The "has this episode aired" predicate was duplicated across ~5-10 call sites** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      `e.firstAired !== null && new Date(e.firstAired) <= now` (or its
      equivalent) had been independently re-typed in
      `apps/api/src/routes/library/shows.ts`, `seasons.ts`, `shared.ts`,
      `metadata/refresh.ts`, `plays.ts`, and several client-side booleans.
      Fixed in commit `e70e7a0` ("Extract a shared hasAired predicate to
      packages/shared"): a new `hasAired()` helper in
      `packages/shared/src/aired.ts` is now imported consistently at every
      one of those sites, plus `ratings.ts` and
      `use-episode-watch-actions.ts` on the client.

- [x] **Season-detail reconciliation issued one `UPDATE` per changed episode instead of one batched query** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      `apps/api/src/routes/library/seasons.ts`'s per-episode reconciliation
      loop (see the entry above) issued one awaited `db.update(episodes)`
      per changed row inside a `for...of`, on every season-detail page
      load. Fixed in commit `e38d481` ("Batch the season-detail
      reconciliation UPDATE into one query"): a single batched `UPDATE`
      using a `CASE WHEN id = ...` per column, scoped with `inArray`,
      replaces the per-row loop.

- [x] **`buildMoviesEvents` duplicated its `spoilerHidden` computation inline, unlike `buildShowsEvents`** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      `apps/api/src/calendar/build.ts`'s `buildShowsEvents` computed
      `spoilerHidden` once and reused it for summary/description (fixing a
      real spoiler-leak bug during M5, see the calendar .ics entry below);
      the structurally-parallel `buildMoviesEvents` still computed
      `user.spoilerProtectionEnabled && !row.watched` twice inline. Not a
      live bug (both occurrences read the same never-mutated values), but
      duplicated-but-consistent code next to the fix for the identical
      class of drift in shows. Fixed in commit `14bb60d` ("Compute
      buildMoviesEvents' spoilerHidden once instead of twice inline").

## Webhooks & scrobbling

- [x] **Plex webhook ingestion** (2026-08-23 15:30 added, done 2026-08-24) — M2\
      Watches now log themselves as you watch, via Plex's own native
      webhook feature (Plex Pass required) — the per-user API tokens
      built in M1 were exactly for this. Built as a source-agnostic core + a thin Plex-specific parser, deliberately, since Tautulli/
      Jellyfin/Emby/Kodi support is wanted next (own TODO item above):
      `apps/api/src/lib/api-tokens.ts`'s `resolveApiToken` authenticates
      via a token in the URL path (Plex's fixed `multipart/form-data`
      POST has no way to attach custom headers — every future source
      uses the same URL-token shape so setup instructions stay
      identical); `apps/api/src/lib/external-match.ts` resolves _any_ of
      a webhook event's external ids (tmdb/tvdb/imdb, whichever it
      handed over) to a local movie/show, checking `external_ids` across
      all of them before falling back to a live cross-provider lookup —
      extracted from `apps/api/src/import/match.ts`'s own
      `resolveViaProvider`/`findViaAlternateIds` (already generic in
      everything but its Trakt-typed `ids` parameter, now shared by
      both); `apps/api/src/webhooks/plex.ts` parses Plex's own payload
      shape (`media.scrobble` events only — Plex's own definition of
      "counts as watched," not something rwnd.tv second-guesses) into
      that source-agnostic shape. Idempotency reuses `plays.sourceRef`'s
      existing partial unique index (ADR 0004 already named this as "the
      dedup key for Plex/Tautulli, no migration needed") — a
      `${ratingKey}:${today's date}` composite key, a deliberate
      imperfect compromise since Plex hands over no stable per-delivery
      event id: collapses same-day retries (the real risk) while still
      allowing a genuine rewatch the next day.\
      New Settings > API tokens UI: once a token exists, the constructed
      webhook URL (built client-side from `window.location.origin`, no
      new backend config) with a copy button and a one-line Plex-Pass
      note.\
      A gap flagged rather than glossed over: exact Plex payload field
      placement (particularly for episodes) couldn't be fully confirmed
      from Plex's own docs alone, which are thin on this — the parser's
      assumptions are covered by unit tests against constructed fixture
      payloads, but real confidence needs a real Plex webhook delivery,
      which only James can trigger.\
      Live-verified on dev.rwnd.tv: the route rejects an invalid token
      (401) and the new Settings UI renders/creates/copies correctly
      against a real token.

- [x] **Multi-user Plex attribution** (2026-08-24 17:10 added, done 2026-08-24) — M2\
      James's ask, from real need: "I have two users on my Plex server,
      myself - the Plex account holder, and another managed user. I want
      only my own watches going into my rwnd.tv data, and I want to
      setup a new rwnd.tv account for the managed user." One webhook URL
      per Plex server now serves every account on it: a new
      `webhook_account_links` table maps `(tokenId, source,
externalAccountId) → userId`, discovered lazily as accounts are
      seen and requiring an explicit claim in Settings > API tokens >
      Linked accounts (assignable to _any_ instance user, not just the
      token's owner). The obvious shortcut — auto-link whichever account
      has Plex's own `id: 1`, which Plex's docs claim is always the
      server owner — was built, then live-tested and found to be simply
      false: James's real account came back as id `274494`, a global
      Plex.tv account id, not a small per-server placeholder. Removed
      entirely rather than patched around; every account, owner
      included, is unclaimed until explicitly linked, no exceptions
      (`apps/api/src/lib/webhook-accounts.ts`'s `resolveWebhookAccount`,
      and the schema doc comment on `webhook_account_links` recording
      why). `apps/api/src/lib/api-tokens.ts`'s `resolveApiToken`
      deliberately stops resolving the token's _owner_ as part of this —
      a webhook request doesn't necessarily belong to them at all.\
      Live-verified end to end on dev.rwnd.tv with a real second Plex
      user and a real second rwnd.tv account ("Carol Bulman"): the
      managed profile's play showed up as an unclaimed account, was
      claimed to the new account in Settings, and the watch appeared in
      that account's own History — never James's.

- [x] **Retroactive replay of watches logged while unclaimed** (2026-08-24 17:20 added, done 2026-08-24) — M2\
      Follow-on to multi-user attribution, James's ask: "when we assign
      the Plex account to the rwnd.tv account, we should retroactively
      add the watches as well" — the account-discovery live test had
      just shown the triggering watch itself getting silently dropped
      (only `console.error`d) rather than recovered once claimed. New
      `pending_webhook_events` table stores the full parsed event
      (typed jsonb — ids, ratingKey, movie/episode shape) whenever an
      account resolves unclaimed, keyed the same way
      `webhook_account_links` is; claiming a link
      (`PATCH /tokens/{id}/webhook-links/{linkId}`) replays every
      pending event for that exact tuple through the same
      `logWebhookPlay` function a live delivery uses
      (`apps/api/src/lib/webhook-plays.ts`, extracted so the two paths
      can never drift apart), then deletes them regardless of
      individual outcome — a one-shot replay, matching how a live
      delivery only ever gets one attempt too. The idempotency key
      (`${ratingKey}:${date}`) is computed from the event's own
      `watchedAt`, not replay time, so a claim happening days later
      doesn't produce a different key than immediate processing would
      have.\
      A genuinely unrecoverable edge case, accepted rather than solved:
      a pending event's _own_ first replay attempt is its only one — if
      the title fails to resolve at that moment (see the two provider
      bugs below, both found via exactly this path), the watch is gone
      for good once the pending row is deleted. Confirmed live twice
      (Blue Planet II, then a Formula 1 session) and accepted as a
      known limitation of "one shot," not treated as a bug in the
      replay mechanism itself.

- [x] **Fixed: episode-vs-show id confusion in TMDB/TVDB provider lookups** (2026-08-24 18:00 added, done 2026-08-24) — M2\
      Found live, twice, via the retroactive-replay path above — both
      times a real watch that should have resolved instead got silently
      dropped. Root cause: some content's external ids identify one of
      its _episodes_, not its show, even where a show-level id is
      expected — confirmed for both TMDB and TVDB, reachable via two
      different code paths.\
      First instance (Blue Planet II, via a _cross-provider_ id lookup):
      Plex's `Guid` array carried an episode-level tmdb/tvdb/imdb id
      where a show-level one was expected. Both
      `TmdbProvider.findByExternalId` and `TvdbProvider.findByExternalId`
      only checked their show/movie-level result fields
      (`tv_results`/`series`), silently discarding a hit that came back
      as an episode instead (`tv_episode_results`/`episode`). Fixed by
      falling back to the episode hit's own show/series id
      (`apps/api/src/providers/tmdb.ts`, `apps/api/src/providers/tvdb.ts`).\
      Second instance (a live F1 qualifying session, via TVDB's _own
      native_ id): the same confusion, but for an id TVDB itself
      issued, hit via `getShow()`'s direct `/series/{id}` fetch rather
      than a cross-provider lookup — the first fix didn't cover this
      path at all. TVDB's id space is global across entity types, so a
      plain series 404 means the id isn't a series id at all; fixed by
      falling back to `/episodes/{id}` for its `seriesId` before giving
      up (`TvdbProvider.getSeriesRecord`). This surfaced a second,
      deeper bug: `resolveShow` (`apps/api/src/lib/media.ts`) was
      storing and returning the _input_ external id rather than the
      provider's own corrected one, so every downstream episode/season
      lookup (and the `external_ids` row itself) kept using the wrong
      id even after `getShow` had already redirected internally. Fixed
      by threading the provider's real `externalId` through
      `resolveShow`'s return value and every caller
      (`resolveShowEpisodes`, `resolveSeasonEpisodes`, `resolveEpisode`,
      `resolveShowFromExternalIds`, and Trakt import's `match.ts`,
      which shared the same bug).\
      Live-verified: re-tested Carol's Plex account against "Formula 1"
      after deploying both fixes — the watch resolved and appeared
      correctly in her History.

- [x] **Fixed: a failed pending-event replay could wedge every other pending event behind it** (2026-08-24 19:20 added, done 2026-08-24) — M2\
      The webhook-link claim route's replay loop
      (`apps/api/src/routes/tokens.ts`) called `logWebhookPlay` for each
      pending event with no per-event error handling — an unexpected
      failure (as opposed to `logWebhookPlay`'s own ordinary "no
      configured provider recognizes this title" case, which already
      returns normally) threw out of the loop entirely, skipping every
      later event in the same batch and skipping the unconditional
      delete afterward too — directly contradicting the route's own
      "whatever happens, the pending rows are gone afterward" design.
      Found live during the Formula 1 investigation above (a TVDB 404
      mid-replay left the pending row stuck, which is what made a clean
      re-test possible once the provider bug was fixed). Fixed by
      wrapping each replay attempt in its own try/catch, logged
      server-side on failure, matching the same "log and move on"
      convention `logWebhookPlay` already uses for a soft no-match.

- [x] **Fixed: cross-source duplicate watches (Trakt import vs. direct Plex webhook)** (2026-08-24 19:45 added, done 2026-08-24) — M2\
      Found live: James runs both Trakt's own Plex scrobbling integration
      and rwnd.tv's new Plex webhook against the same Plex server, so the
      same real watch could land in Trakt's history _and_ rwnd.tv's own
      webhook independently — a later Trakt import inserted a second
      `plays` row for a watch the webhook had already logged directly,
      since the two pipelines' `sourceRef`s differ and
      `plays_user_source_ref_idx`'s uniqueness is scoped per-source.
      Confirmed and manually cleaned up for Blue Planet II S1E3-5 on
      James's account before the fix.\
      New `apps/api/src/lib/plays.ts`'s `hasCrossSourceDuplicate`, called
      before every `import`/`plex` `plays` insert
      (`apps/api/src/import/trakt.ts`'s `processHistoryItem`,
      `apps/api/src/lib/webhook-plays.ts`'s `logWebhookPlay`): skips the
      insert if a play already exists for the same user/entity/calendar
      day (UTC) from the _other_ automated source. Deliberately scoped to
      `import`/`plex` only — a `manual` watch is the user's own explicit
      action, not a scrobble, and can legitimately coexist with (or
      precede) an automated one the same day without being a duplicate.
      "Same calendar day, different automated source" is an accepted,
      imperfect heuristic, not a full merge/reconciliation: first writer
      wins outright (the later one is simply dropped, nothing is
      updated), and a genuine same-day rewatch caught once by each
      pipeline — rare but possible — would be silently treated as a
      duplicate too. Judged an acceptable tradeoff against the
      alternative (every dual-pipeline watch double-counted), and not
      worth the added complexity of picking a "winner" between sources
      that disagree, which the original TODO had flagged as unresolved.

- [x] **Fixed: Trakt import's itemsImported count was noise, not a real number** (2026-08-24 20:00 added, done 2026-08-24) — M2\
      James's ask, live: re-running an import against an already-up-to-
      date Trakt account reported dozens of "items imported" with nothing
      actually new anywhere — confusing, and the opposite of what a user
      needs to trust the number. Root cause: `processRatingItem`/
      `processWatchlistItem`/`processDroppedItem` (`apps/api/src/import/
trakt.ts`) always returned `'imported'` on a successful match,
      regardless of whether the `onConflictDoUpdate` upsert actually
      changed anything — re-confirming identical Trakt data every run
      counted as "imported" every single time. Fixed with drizzle's
      `setWhere` on each upsert (comparing the incoming values against
      what's already stored), so `RETURNING` — and therefore the
      `'imported'`/`'skipped'` outcome — only fires on a genuine insert or
      an actual data change.\
      Surfaced a real, separate bug while fixing this: a raw `Date`
      interpolated directly into a `sql`-tagged template (the
      `dropped_shows` `setWhere` condition) doesn't get the same value
      serialization `values()`/`set()` apply — it stringifies via
      `Date.prototype.toString()` instead of an ISO string, an invalid
      timestamptz literal that silently failed every dropped-show
      write (caught by the per-item error handler, so the job still
      "completed," just having quietly done nothing). Fixed by passing
      an explicit `.toISOString()` + `::timestamptz` cast instead.\
      Live-verified against James's real ~11,300-item Trakt account: a
      re-import now reports 0 imported / 11286 processed / 5 unmatched,
      accurately reflecting that nothing had actually changed.

- [x] **Self-hosted the TMDB/TVDB attribution logos instead of hotlinking them** (2026-08-24 20:20 added, done 2026-08-24) — M2\
      James spotted the show/season/episode pages' TMDB rating badge
      directly hotlinking `themoviedb.org/assets/...svg` — the likely real
      cause of the "TMDB icon seems broken" report investigated earlier
      today (that investigation confirmed the asset loaded fine _in that
      moment_, but never ruled out TMDB's CDN being unreliable at other
      times, which is exactly the failure mode a hotlink risks and a
      self-hosted copy doesn't). Same pattern existed for both of TheTVDB's
      attribution logo variants.\
      Checked TMDB's and TheTVDB's own attribution pages and API terms of
      use before changing anything (`docs/TODO_ARCHIVE.md`'s TVDB
      licensing entry already covers verifying compliance rather than
      assuming it): neither requires serving the logo live from the
      provider's own domain. TMDB's terms only require the logo be used
      unmodified and less prominently than this app's own branding, and
      their attribution page itself offers the SVG as a direct download.
      TheTVDB's api-information page requires a direct _link_ to
      TheTVDB.com (already handled by `tvdbSeriesUrl`/`tvdbSeasonUrl`/etc.
      in `apps/web/src/lib/tvdb.ts`) but says nothing about the logo
      image's own hosting.\
      All three logos (`apps/web/src/lib/tmdb.ts`'s TMDB_LOGO_URL,
      `apps/web/src/lib/tvdb.ts`'s TVDB_LOGO_LIGHT_BG_URL/
      TVDB_LOGO_DARK_BG_URL) downloaded byte-for-byte and committed to
      `apps/web/public/attribution/` — served as static files (not run
      through Vite's hashed-asset pipeline, so the URL stays stable)
      rather than fetched live from themoviedb.org/thetvdb.com. Also
      updated `EpisodeDetailPage.tsx`/`SeasonDetailPage.tsx`'s own
      duplicated TMDB_LOGO_URL constants (same per-file icon precedent as
      before — see their own doc comments) and README.md's attribution
      footer (now a repo-relative path GitHub resolves from the repo
      itself, not TMDB's CDN). Explicitly accepted tradeoff, matching
      `lib/tmdb.ts`'s own prior doc comment on why hotlinking was tried
      first: a self-hosted copy needs a manual re-download if TMDB/TVDB
      ever redesign their logo, in exchange for no longer depending on
      their CDN's uptime for something as basic as an attribution icon
      rendering correctly.\
      Live-verified on dev.rwnd.tv: all three logos render correctly and
      `img.src` for each now resolves to `dev.rwnd.tv/attribution/...`,
      not the original third-party domain.

- [x] **Fixed: resolveShow created a duplicate show when a redirected id was already known under its own** (2026-08-24 21:45 added, done 2026-08-24) — M2\
      Fallout from the earlier TVDB native-id fix: when `TvdbProvider.getShow`
      redirects an episode-shaped input id to a show's real id (see the
      "TVDB id-space collision" entry above), `resolveShow`
      (`apps/api/src/lib/media.ts`) never re-checked whether _that_
      corrected id already mapped to a show it already knew about. It
      created a genuine duplicate `shows` row instead — the duplicate's
      own `external_ids` insert then silently no-ops against the
      original's existing row (unique on `(entityType, source,
externalId)` alone), but nothing then stopped
      `backfillExternalIdBundle` (`apps/api/src/lib/external-match.ts`)
      from giving the duplicate a _wrong_ external_ids row of its own —
      the raw, uncorrected id, since `entityId` differs so no unique
      index caught it. Found live: Carol's Plex account produced four
      separate "Formula 1" shows on dev over the course of testing (the
      real one with James's 343-play history, plus three junk
      duplicates holding one or two of Carol's plays each), which broke
      the Dashboard's On Deck/Up Next rows outright (500s) once one of
      the duplicates' broken external id got queried directly.\
      Fixed by re-checking `lookupShowByExternalId` against the
      _canonical_ (corrected) id before creating a new show, reusing the
      existing one if found. Manually repaired the already-corrupted
      data on both dev (3 duplicate shows, 2 misplaced plays) and prod
      (1 duplicate, 1 misplaced play) by repointing the misplaced plays
      to the correct show's matching episodes and deleting the orphaned
      duplicate show rows — a one-off data fix, not something the code
      change itself could retroactively undo.

- [x] **Fixed: switching accounts needed a hard refresh, and a first attempted fix broke login/logout outright** (2026-08-24 21:15 added, done 2026-08-24) — M2\
      James's ask, from real multi-account use: switching between "James
      Bulman" and "Carol Bulman" on a shared browser needed an F5/Ctrl-F5
      to see accurate content — login/logout only ever invalidated the
      `['auth','me']` query, leaving every other cached query (library,
      history, on-deck, show/episode pages, ...) holding the _previous_
      account's data, compounded by a 30-second default `staleTime` that
      meant React Query wouldn't even attempt a background refetch in
      that window.\
      First attempt — `queryClient.clear()` plus an explicit
      `refetchQueries(['auth','me'])` on both login and logout — made
      things _worse_, not better: clicking Log in or Log out visibly did
      nothing until a hard refresh, live-verified repeatedly on dev.
      Chased several wrong leads before finding the real cause (a 503
      that turned out to be a real but unrelated intermittent glitch,
      ruled-out browser extensions, ruled-out nginx-pm config — dev has
      an IP-allowlist prod doesn't, but it wasn't the cause either).\
      The decisive test, at James's suggestion to compare _code_ rather
      than infra: temporarily reverted dev's `Sidebar.tsx`/`LoginPage.tsx`
      to byte-identical copies of what prod was still running (the
      original plain-`invalidateQueries` version, since prod hadn't been
      promoted past commit `e297c92` yet) — dev worked perfectly with
      that code, conclusively proving the `clear()`+`refetchQueries`
      change itself was the bug, not environment. Root cause:
      `queryClient.clear()` destroys the `['auth','me']` query object
      entirely; calling `refetchQueries` on that same key immediately
      afterward races against React re-subscribing `AuthProvider`'s
      already-mounted observer to a freshly-recreated query — the
      refetch call can find nothing to refetch yet and silently no-ops,
      leaving `user` stuck until something forces a remount (a hard
      refresh).\
      Real fix: `queryClient.removeQueries({ predicate: (query) =>
query.queryKey[0] !== 'auth' })` — drops every _other_ cached query
      but leaves `auth/me`'s own query object, and therefore
      AuthProvider's live observer, untouched — followed by a plain
      `invalidateQueries(['auth','me'])`, the same call that already
      worked reliably before any of this. Live-verified on dev: login and
      logout both update immediately, and switching between James's and
      Carol's accounts no longer needs a refresh to show correct content.

- [x] **Webhook attribution consent rework: link codes instead of direct-assign** (2026-09-02 added, done 2026-09-02)\
      Closes a gap the M3 security review (ADR 0007) flagged but never
      actually tracked: `GET /tokens/{id}/webhook-links` returned every
      instance user's id and display name as `assignableUsers`, and the
      token owner could `PATCH` any unclaimed (or already-linked) link
      to any of them directly, with zero involvement from the person
      being attributed. Real functionality (multi-user Plex support,
      see the entry above), but a consent gap the ADR's own "Trust
      model" section promised a follow-up for, which never made it into
      this file.\
      New model, deliberately close to the existing `invites` mechanism
      rather than inventing new conventions: a token owner links an
      account to *themselves* instantly (`POST .../link`, no code
      needed), or generates a one-time code for anyone else
      (`POST .../link-code`, same hashed-code/shown-once/7-day-TTL shape
      as `invites`), which the actual target redeems
      (`POST /webhook-links/redeem`, a new `webhook-links.ts` route
      file, session-authed as the redeemer rather than scoped under the
      token) either via the code's own emailed link
      (`LinkWebhookAccountPage.tsx`, a confirmation step rather than
      auto-firing on load, since a stale session on a shared device
      could otherwise attribute someone else's history silently) or by
      typing the code into `LinkedAccountsPanel.tsx` on the Settings
      page. The direct-assign `PATCH` and `assignableUsers` are both
      gone entirely, no admin escape hatch. `POST /tokens` deliberately
      stays open to non-admins: once attribution requires a code the
      target redeems, gating who can create a token buys nothing.\
      New `webhook_link_codes` table, a shared
      `replayPendingWebhookEvents` helper extracted out of the old
      inline `PATCH` handler so self-link and code-redeem can't drift
      apart, and a new `sendWebhookLinkEmail` (worded per the instance's
      `registrationMode`, never interpolating the external account's own
      possibly-attacker-influenced display name into the email body).\
      Renamed "claim" to "link" throughout (routes, DB table, function
      and component names, UI copy) partway through this work, James
      2026-09-02: "small pain now for long term future consistency" -
      users would understand "link" more readily than "claim". Also
      merged the standalone claim/link panel into
      `LinkedAccountsPanel.tsx` alongside the caller's own linked
      accounts list (previously two separate Settings-page panels for
      what's really one feature), which needed the pre-existing
      per-token "Linked accounts" list on `TokensPanel.tsx` renamed to
      "Detected accounts" to avoid two same-named panels on one page.\
      Two adjacent bugs found and fixed while this was fresh in view:
      unlinking from one of these two panels left the other showing
      stale state until a manual refresh (React Query cache invalidation
      only covered one panel's own query key); and the per-token
      Detected accounts list had no `ORDER BY` at all, so its row order
      could silently shuffle after an unrelated UPDATE (e.g. a
      link/unlink elsewhere) - fixed to sort alphabetically by account
      name, case-insensitively (`lower()`, since this instance's
      `en_US.utf8` collation otherwise sorts every capitalized name
      ahead of every lowercase one rather than interleaving them).\
      `docs/adr/0007-security-posture.md` carries a dated addendum
      superseding the two relevant Accepted-risk rows.

- [x] **Jellyfin and Emby webhook ingestion, on a newly source-agnostic core** (2026-09-11 added, done 2026-09-11)\
      The scoped-down half of "Tautulli/Jellyfin/Emby/Kodi webhook
      ingestion" (Roadmap M4; Tautulli and Kodi stay open, see the
      retitled TODO.md item). Verified against real payloads first,
      not built on guesswork: ephemeral Jellyfin and Emby containers
      were stood up on the home-server, pointed read-only at the real
      Plex media library, and driven through actual playback via
      browser automation to capture genuine webhook deliveries with a
      throwaway echo-server listener, all torn down afterward with no
      lasting infrastructure. That capture caught two real surprises
      before any parser code shipped: Emby's "Webhooks" notification
      always posts `multipart/form-data` with a `data` field
      regardless of its own "Request content type" setting (same
      mechanism as Plex, not the flat JSON originally assumed), and
      its `Item.ProviderIds` key casing is genuinely inconsistent
      between content types (a movie used `Tmdb`/`Imdb`/`Tvdb`, an
      episode used `Tvdb`/`EIDR`/`IMDB`/`Official Website` with no
      `Tmdb` key at all), so the parser lowercases every key before
      matching.\
      Before writing either parser, the previously Plex-specific core
      was widened for real: `play_source`/`webhook_source` enums
      gained `jellyfin`/`emby`; `WatchEvent`/`IncomingWatchEvent`
      moved to a shared `apps/api/src/webhooks/types.ts`;
      `AUTOMATED_SOURCES` (cross-source same-day dedup) widened to
      cover all three (superseded later the same day, see the
      "Play deduplication reworked" entry below); and the three
      separate Plex-only routes
      collapsed into one `POST /webhooks/:source/:token`, dispatching
      on a per-source `{bodyFormat, parse}` registry
      (`apps/api/src/webhooks/index.ts`) rather than tripling the
      security-reviewed surface. The rate limiter's bucket key
      deliberately stayed source-agnostic (one 120/min budget per
      token, shared across all three sources it's used with), guarded
      by a new regression test in `hardening.test.ts`.\
      UI: `TokensPanel.tsx` now shows one webhook URL and instructions
      block per source; `LinkedAccountsPanel.tsx` and the link-code
      email both use a shared `WEBHOOK_SOURCE_LABELS` map instead of a
      Plex-only local one. `docs/self-hosting.md` gained `## Connecting
      Jellyfin`/`## Connecting Emby` sections alongside the existing
      Plex one, with the multi-user-linking explanation lifted into
      one shared section covering all three. The landing page FAQ's
      "Jellyfin, Emby or Kodi?" answer now says so, rather than "not
      yet."

- [x] **Play deduplication reworked: source priority + advisory-lock concurrency, plus a "now watching" bound fix** (2026-09-11 added, done 2026-09-11)\
      Found live testing the Jellyfin/Emby entry above: watching the
      same Severance episode on Jellyfin then Emby about an hour apart
      collapsed into a single play, because `hasCrossSourceDuplicate`
      (`apps/api/src/lib/plays.ts`) treated "same UTC calendar day" as
      "the same real watch" across any two automated sources, plex/
      jellyfin/emby included. Replaced with `reconcilePlayDuplicates`:
      a source priority (origin — plex/jellyfin/emby — beats manual,
      manual beats import) evaluated within a 15-minute sliding window
      instead of a day-wide bucket, so two origin sources never
      suppress each other regardless of timing, manual only ever
      defers to an origin, and import defers to everything including
      another import (tie-broken by keeping the *newer* contained
      `watchedAt`, since `plays.watchedAt` records when playback
      finished, not started — a completion signal can only fire at or
      before the true finish, so the later of two candidates is closer
      to reality).\
      This is no longer "skip inserting the newcomer": a higher-
      priority event now deletes an existing lower-priority row it
      conflicts with, so a manual log or an import can be superseded
      later by a live webhook reporting the same watch. The whole
      reconciliation (conflict read, any deletes, the insert) runs
      inside one transaction behind a Postgres
      `pg_advisory_xact_lock(hashtext(userId), hashtext(entityId))` —
      needed because two requests for the same user/entity (a webhook
      and a retry of that exact delivery, most plausibly, since a
      media server only retries because the first attempt is *still
      being processed*) can otherwise interleave their conflict checks
      and both decide to insert, a real check-then-act race, not a
      hypothetical one. This also replaced the old `dailySourceRef`
      day-bucket that collapsed same-source webhook retries
      (`webhook-plays.ts`): its bucket-edge problem is exactly what
      caused the cross-source bug above, so it's gone too, replaced by
      a tighter 5-minute same-origin-source window inside the same
      advisory-lock-guarded check.\
      Separately, live-testing this surfaced a real, unrelated bug:
      `WatchDateDialog.tsx`'s "now watching" mode deliberately logs a
      *predicted finish time* (`now + runtime`) for a watch still in
      progress, but `POST /plays`/`PATCH /plays/{id}` rejected any
      `watchedAt` later than the literal current time, with no
      allowance for that — silently, since the mutation had no error
      handler. Fixed by widening `resolveMovie`/`resolveEpisode`
      (`apps/api/src/lib/media.ts`) to also return `runtimeMinutes`
      (already fetched, just not exposed) and validating against
      `now + runtime` instead of a flat "now", mirroring the
      frontend's own bound exactly; added `console.error` logging on
      rejection for future diagnosability. Verified against three real
      failure/success live tests on dev.rwnd.tv (not just written
      tests) before and after each fix, including one that briefly
      looked like a client/server clock-skew issue (ruled out via
      time.is and a direct container-vs-host clock comparison) before
      the real cause — a stale locally-cached episode runtime
      diverging from the provider's live value shown on the page — was
      found and logged separately (`docs/TODO.md`, "Season/episode
      pages can drift from the runtime...").

- [x] **Tautulli webhook ingestion, on the same source-agnostic core** (2026-09-14 added, done 2026-09-14)\
      The Tautulli half of "Tautulli/Kodi webhook ingestion" (Roadmap
      M4; Kodi stays open, see the retitled TODO.md item). Verified
      against real deliveries first, not built on guesswork: an
      ephemeral Tautulli container was stood up on the home-server,
      pointed read-only at the real Plex server, with its watched-
      percent thresholds temporarily lowered so the Watched trigger
      fired within seconds instead of needing a real 85% playthrough;
      real movie and episode deliveries were captured via a throwaway
      echo listener, then everything was torn down with no lasting
      infrastructure.\
      Tautulli's webhook body has no fixed shape at all, so rather than
      a plain payload parser, rwnd.tv ships a JSON template
      (`apps/api/src/webhooks/tautulli.ts`, also copyable from Settings
      > API tokens) that the self-hoster pastes into Tautulli's
      "Watched" trigger. The capture caught two things guessing would
      have missed: an unrecognized or unavailable token renders as the
      literal text `{token}` rather than an empty string (guarded
      against locally in the parser, not added to `coerce.ts`, since
      it's specific to Tautulli's own formatter), and Tautulli's own
      TMDB/TVmaze lookups are off by default, so a modern Plex library
      often has no external id to hand over until they're enabled
      (documented in `docs/self-hosting.md`).\
      The one genuinely new problem: Tautulli monitors Plex, so a
      self-hoster who linked both `plex` and `tautulli` against the
      *same* server would have every watch reported twice, by two
      different `ORIGIN_SOURCES` (`apps/api/src/lib/plays.ts`) minutes
      apart. Teaching `reconcilePlayDuplicates` a same-server exception
      was considered and rejected — it would only be correct at each
      source's *default* watched-percent threshold, and silently wrong
      the moment a self-hoster changed either one. Instead, a physical-
      server identity is captured and checked at link time: Plex's own
      `Server.uuid` and Tautulli's `{server_machine_id}` are the same
      identifier (live-confirmed by comparing a captured Tautulli
      delivery against that same Plex server's own `GET /identity`),
      stored on each webhook account link
      (`webhook_account_links.external_server_id`, refreshed on every
      sighting so an existing link backfills itself), and checked by
      `hasConflictingServerLink`
      (`apps/api/src/lib/webhook-accounts.ts`) in both link paths — the
      second link is refused outright, with the reason shown in
      Settings, rather than cleaned up after the fact. A *different*
      Plex server without Plex Pass still links normally: the check only
      refuses a matching server id, never a source pairing alone. This
      needed no change to `reconcilePlayDuplicates` itself, or to its
      own heavily-reasoned doc comments.\
      Also fixed along the way: Tautulli's own "Test Webhook" button
      sends a genuinely empty body (confirmed live), which the shared
      webhook route previously rejected with a 400 before any parser
      ever ran, meaning a self-hoster's very first click while setting
      this up would have looked broken. Now a 200 no-op, the same as any
      other event with nothing to act on
      (`apps/api/src/routes/webhooks.ts`). Separately, a stale doc
      comment on `apps/api/src/webhooks/jellyfin.ts` referenced a
      Handlebars fallback template that was never actually written into
      `docs/self-hosting.md` — added it in the same pass, since this
      entry is centrally about a pasted template.

## Auth & accounts

- [x] **"Forgot password" / account recovery, and email verification** (2026-08-23 15:46 added, done 2026-08-25) — M2\
      No password-reset flow existed for local accounts — a locked-out
      user had no self-service way back in. James, mid-build: fold in
      email verification too, since it needs the exact same outbound-email
      groundwork.\
      **Design pass before building** — the real decision was email
      transport. Considered SMTP vs. a transactional-email API (Resend,
      Postmark, etc.); went with plain SMTP deliberately, matching this
      project's existing "bring your own credentials" pattern (TMDB/TVDB/
      Trakt) rather than taking a dependency on one vendor's SDK — any
      self-hoster's own mail relay works (Gmail with an App Password, a
      transactional provider's own SMTP endpoint, a self-run server).
      James is running it against Gmail SMTP with a dedicated App Password
      for `james.bulman@rwnd.tv`.\
      **Schema**: `users.emailVerifiedAt` (nullable timestamp) plus two new
      single-use hashed-opaque-token tables, `password_reset_tokens` and
      `email_verification_tokens` — same `generateSecret`/`hashSecret`
      pair sessions/API tokens already use, deleted on redemption whether
      valid or not (no `usedBy` accountability need like `invites` has).
      Migration 0017 backfills `emailVerifiedAt = createdAt` for every
      account that existed before this shipped — already-in-use accounts
      aren't retroactively asked to reverify an address that was working
      fine; only accounts registered from here on start out unverified.
      The first-run admin account (`POST /setup`) is pre-verified too,
      not sent an email — that's the person deploying the instance, not
      someone whose address needs confirming.\
      **New env vars** (`apps/api/src/env.ts`): `SMTP_HOST`/`PORT`/`USER`/
      `PASS`/`FROM` + `APP_URL` (needed to build the actual links a sent
      email points at — no reliable way to derive a public URL from a
      request's own Host header behind an arbitrary reverse-proxy setup).
      All required together once `SMTP_HOST` is set, same "optional
      group, feature hides itself when unset" pattern as `TRAKT_CLIENT_ID`/
      `BACKUP_DIR`. New `instanceSettingsSchema.emailConfigured` flag
      (`GET /settings`) gates LoginPage's "Forgot password?" link and
      ProfilePage's resend-verification action — redeeming a token you
      already have (`POST /auth/reset-password`, `POST /auth/verify-email`)
      isn't gated the same way, since that only needs the token to still
      be valid, not SMTP to be configured right now.\
      **New routes** (`apps/api/src/routes/auth.ts`): `POST
/auth/forgot-password` (always 204 regardless of whether the email
      matched an account — anti-enumeration, same reasoning as login's
      generic "invalid email or password"), `POST /auth/reset-password`
      (redeems the token, updates the `local` credential, then
      `revokeAllSessions` — new session.ts helper — the standard
      "changing your password logs out everyone else" practice), `POST
/auth/verify-email`, `POST /auth/resend-verification` (drops any
      previously-issued token for the user first). Registration
      (`POST /auth/register`) now also sends a verification email,
      best-effort — a broken SMTP relay logs server-side but doesn't fail
      the registration itself, since the account was already created.\
      **New frontend pages**: `ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx`,
      `VerifyEmailPage.tsx` (public routes, same shape as LoginPage/
      RegisterPage). `VerifyEmailPage.tsx` fires its `POST` via `useQuery`
      on mount rather than an imperative `useMutation` in a `useEffect` —
      React Query dedupes an identical in-flight query across a
      StrictMode double-mount, so the single-use token only actually gets
      redeemed once; the equivalent effect+mutation would consume it
      twice in dev.\
      **Found live while testing, built the same session**: no way to
      change a password while already logged in — the reset flow was the
      _only_ path to a new password, even for someone who already knew
      their current one. Added `POST /auth/me/password` (current-password
      check via `verifyPassword`, then the same credential-update code
      reset-password uses) plus a new `revokeOtherSessions` session.ts
      helper — deliberately keeps the session making the request alive
      (unlike reset's `revokeAllSessions`), since proving you know both
      the current and new password isn't the same situation as an
      anonymous reset.\
      **Profile → Account, same day, then two quick follow-up tweaks**:
      James asked for the page (still `/profile` at the time) to be
      renamed "Account" and laid out as named sections. Final shape,
      after two more small asks the same session: page title "Account"
      with Log out inline on the same row, top-right (started as its own
      bottom-of-page section, moved here since James wanted it reachable
      without scrolling past everything else); then Profile (photo,
      display name — moved to lead the page after first landing lower
      down); then Email + Change Password with no section heading of
      their own (the page's own "Account" title already says what they
      are); then Preferences (language, theme); then Advanced Preferences
      (spoiler protection, on-deck fill-gaps — collapsed by default, a
      native `<details>` rather than bespoke show/hide state, for free
      keyboard support). Route moved `/profile` → `/account`;
      `ProfilePage.tsx`/`ProfileForm.tsx`/`components/profile/` all
      renamed/split into `AccountPage.tsx` and `components/account/`'s
      `EmailCard.tsx`/`ChangePasswordCard.tsx`/`ProfileCard.tsx`/
      `PreferencesCard.tsx`/`AdvancedPreferencesCard.tsx`/
      `LogoutButton.tsx` (a plain button once it stopped being its own
      section, no `Card` wrapper) — Profile/Preferences/Advanced
      Preferences each save independently (`updateProfileRequestSchema`'s
      fields are already all optional, so each card's mutation just
      sends its own subset) rather than one cross-card form, matching
      the section split visually. `profile.*` i18n namespace renamed to
      `account.*` in both locales, plus three new section-title keys;
      `nav.profile` → `nav.account`.\
      **A real incident during testing, not just a design note**: asked
      James to test SMTP delivery against his own real account early on;
      he confirmed the email arrived but I never redeemed that link.
      Later, testing the _separate_ throwaway test account's reset flow,
      he pasted that older real-account email's link by mistake (both
      emails share the identical subject line) — I redeemed it without
      realizing, which actually changed his real account's password and
      revoked its sessions. Caught immediately via direct DB verification
      (argon2 `verify()` against the stored hash, run inside the
      container) once the throwaway account's own login unexpectedly
      failed with the "right" password. Told James immediately with the
      actual temporary password so he could get back in, rather than
      quietly investigating first — he confirmed logging back in worked.
      Net result was a real (if unintended) live confirmation that
      redemption, credential update, and session revocation all work
      correctly end to end.\
      **Verified live on `dev.rwnd.tv`**, throughout, including some
      unintentionally: SMTP-unconfigured default state (no login link, a
      clean "Email is not configured" error rather than a bad failure);
      real Gmail SMTP delivery for both verification and reset emails
      (with a real From-header gotcha found and fixed along the way —
      Gmail's SMTP silently rewrites an unverified From address to the
      authenticated account's own, since `SMTP_FROM` wasn't yet a
      verified "Send mail as" alias); verification click-through and its
      single-use enforcement (replaying the same link correctly shows
      "invalid or has expired"); full reset-password completion including
      session revocation (proven, if by accident, against a real
      account); change-password's wrong-password rejection, the updated
      password taking effect, and the initiating session staying alive
      while the old password stopped working; and, after the Account
      rename, the final page layout itself — every section in the right
      place, Advanced Preferences collapsed by default and expanding on
      click.

- [x] **Change email address (with verification before it takes effect)** (2026-08-25 added and done)\
      James, naming this and Delete account (see TODO.md) the remaining
      holes in account management once the rest of Account had shipped.
      Explicit requirement: the new address has to be verified _before_
      the change is allowed, not after — so `users.email` isn't touched
      at all until a confirmation link sent to the _new_ address is
      actually clicked.\
      New `email_change_tokens` table (migration 0018) — same hashed-
      opaque-token/deleted-on-redemption shape as `password_reset_tokens`/
      `email_verification_tokens`, but also carries the candidate
      `newEmail` itself (as `citext`, matching `users.email`'s case-
      insensitive uniqueness), since nothing on the user row changes
      until redemption. Deliberately a separate table rather than
      reusing `email_verification_tokens` with an implicit "does this
      user have a pending address?" branch — see its doc comment in
      schema.ts.\
      `POST /auth/me/email` (requireAuth + requireEmailConfigured —
      pointless without SMTP to deliver the confirmation) re-proves the
      current password first (same reasoning as `POST /auth/me/password`:
      a stolen session cookie alone shouldn't be able to redirect where
      account-recovery mail goes), rejects an unchanged address and one
      already claimed by another account, then creates the token and
      emails the _new_ address via a new `sendEmailChangeVerification`
      (never the current address — confirming ownership of the new one
      is the whole point). `POST /auth/confirm-email-change` (public, no
      auth — same reasoning as `/auth/verify-email`/`/auth/reset-password`:
      redeeming a token you already have doesn't need you logged in as
      anyone) redeems the token, re-checks the address is still free
      (someone else could have claimed it since the token was issued),
      then writes `users.email`/`emailVerifiedAt` together — the
      confirmation click itself is what proves ownership, so the new
      address is already verified the instant it's set, same as a
      fresh registration link.\
      `EmailCard.tsx` grew a "Change email" toggle (gated on
      `emailConfigured`, same as the resend-verification action) that
      reveals a small new-email/current-password form; new
      `ConfirmEmailChangePage.tsx` (`/confirm-email-change`) mirrors
      `VerifyEmailPage.tsx`'s `useQuery`-on-mount shape for the same
      StrictMode-double-mount reason.\
      **Verified live on `dev.rwnd.tv`** against the throwaway test
      account (not James's real one, learning from the earlier reset-
      link mix-up): wrong-current-password rejected, changing to an
      address already in use (James's real account) rejected, a real
      Gmail-delivered confirmation email (once located — Gmail was
      silently applying a filter that skipped the inbox and marked it
      read, unrelated to delivery itself, which still succeeded every
      time), confirming actually swaps the email and marks it verified,
      logging in with the old address stops working while the new one
      works immediately, replaying the same confirmation link correctly
      shows "invalid or expired", and the "Change email"/Cancel toggle
      in the UI itself.

- [x] **Delete account** (2026-08-25 added and done)\
      James, naming this and change-email (done, above) as the remaining
      holes in account management. Specific asks: bottom of the Account
      page, a warning plus a red button (not just the button), and a
      confirmation dialog requiring the account's email and current
      password re-entered.\
      `DELETE /auth/me` (requireAuth): re-verifies the current password
      first (same "prove you know it" reasoning as change-password/
      change-email), then checks the typed email matches the account's
      actual one — that check isn't itself a security gate (the password
      is), just a deliberate extra step against an accidental click, the
      same "type the repo name to confirm" pattern GitHub uses. No new
      migration needed — every table referencing `users` already
      cascade-deletes on the FK (`plays`, `ratings`, `watchlist_items`,
      `dropped_shows`, `sessions`, `api_tokens` and in turn its own
      `webhook_account_links`/`pending_webhook_events`,
      `user_credentials`, `trakt_connections`, `import_jobs`, and the
      three account-token tables), so `DELETE FROM users` alone does the
      whole job.\
      First cut, unilaterally rather than asked about: an admin who's the
      instance's _only_ admin can't delete their own account — no route
      exists yet to promote another user to admin, so blocking felt like
      the safer failure mode versus an instance permanently losing access
      to Settings > Instance for everyone. James, same session, wanted
      something simpler as a first step instead while he thinks through
      what "more sophisticated" should actually look like: **no admin
      account can delete itself at all**, full stop, not just a sole
      admin — both server-side (`DELETE /auth/me` 403s any admin,
      checked first, before even looking at the password/email fields)
      and in the UI (`DeleteAccountCard.tsx`'s button disabled with an
      explanatory note, rather than the whole card hidden — same "still
      visible, just not usable, with a stated reason" shape as Clear
      database's own disabled state in DatabasePanel.tsx). The server
      check is what actually matters; the disabled button is only ever a
      UX convenience layered on top.\
      New `DeleteAccountCard.tsx`, last on AccountPage.tsx, deliberately
      — the most destructive action on the page shouldn't compete for
      attention with everything above it. Red `<h2>` title (not just the
      button), a warning paragraph, then the dialog (built on the
      existing `Dialog.tsx`, same component DatabasePanel.tsx's own
      destructive-action confirmations already use) with email +
      password fields and a red submit button.\
      **Verified live on `dev.rwnd.tv`**, in two passes. Against the
      throwaway test account (conveniently retiring it at the same time
      — the one thing still outstanding from earlier in the session):
      wrong-password and mismatched-email both correctly rejected;
      temporarily promoting the test account to a second admin and
      deleting it still succeeded at the time (the original sole-admin-
      only rule, before the same-session revision above) without being
      blocked; the account, and everything under it, fully gone from the
      database afterward with no orphaned rows or FK errors, and its old
      credentials immediately stopped working for login. After the
      revision to a blanket admin block: called `DELETE /auth/me`
      directly against James's real (admin) session with deliberately
      wrong email/password, confirmed a 403 "Admin accounts can't be
      deleted" came back before either confirmation field was even
      checked, and confirmed his account was completely untouched
      afterward (`GET /auth/me` unchanged) — proving the block runs
      first and is unconditional, not something a self-hoster could
      route around by knowing the right password. Disabled-button UI
      state (faded button + "Admin accounts can't be deleted yet." note)
      confirmed visually against James's real account too.

- [x] **Require SMTP before registration/setup can be open, and validate the account-management pathways end to end** (2026-08-25 added and done)\
      James: SMTP being configured should be a hard prerequisite for
      opening account creation at all — including `/setup`'s first-admin
      creation, not just ordinary `/register` — since the first admin's
      address needs the same verification machinery as everyone else's.
      When it isn't configured, the landing/setup/register page should
      show a bold warning rather than offering a form that can't actually
      work.\
      `POST /setup` and `POST /auth/register` both now 403 with
      `isEmailConfigured()` checked first — for register, ahead of the
      existing `registrationMode` check, so it blocks even when an admin
      has explicitly set registration to "open". `SetupPage.tsx` replaces
      its form entirely with a bold red warning card
      (`setup.emailRequiredTitle`/`emailRequiredBody`) when
      `usePublicSettings().emailConfigured` is false and setup is still
      required; `RegisterPage.tsx` gets an equivalent blocked card
      (`register.emailNotConfigured`) alongside its existing
      registration-closed one; `LoginPage.tsx`'s "Register" prompt now
      also checks `emailConfigured`, on top of the existing
      `registrationMode` check, so it doesn't link somewhere that would
      just bounce. Login itself is untouched by any of this — an
      instance with existing accounts keeps working normally even if
      SMTP later goes away; only _creating_ an account needs it.\
      **Verified live**, on a genuinely separate throwaway instance
      rather than `dev.rwnd.tv` (registration completing/deleting
      accounts there would be indistinguishable from real usage): a
      sibling Postgres database on `rwnd-tv-dev-postgres`
      (`rwnd_setup_test`, later a second one, `rwnd_setup_test2`, for the
      no-admin-yet case), and a throwaway container from the same
      already-built `rwnd-tv-dev:local` image, `--env-file` pointing at a
      copy of the real dev env with only `DATABASE_URL`/`SMTP_HOST`
      overridden (generated with `sed` entirely server-side so no
      credential ever appeared in a command or its output), on the same
      `docker_default` network so it could reach Postgres by container
      name. Both fully removed afterward (`docker rm -f`, `DROP
DATABASE` ×2) — zero residue.\
      Covered, across three container runs on that instance: (1) SMTP
      configured, no admin yet — `/setup`'s real form renders and
      completing it works exactly as before, admin created
      pre-verified; (2) same database (admin now exists), SMTP stripped
      — `/register` returns the new blocked message via the API even
      with `registrationMode` explicitly set to `open`, the "Register"
      link disappears from `/login`, and logging in as the existing
      admin still succeeds normally; (3) a brand-new empty database,
      SMTP stripped from the start — `/setup` shows the bold warning
      card with no form, and `POST /setup` called directly (bypassing
      the UI entirely) still 403s, proving the block is real
      server-side enforcement and not just a hidden form.\
      Also covered, against that same instance's admin/second-user
      accounts, the four other pathways James asked to have validated
      rather than just reasoned about: submitting your own current
      address to `POST /auth/me/email` is rejected with "That's already
      your email address" (a genuinely different address still
      succeeds, 204); changing your password from one logged-in session
      revokes a second, separate session for the same account (401 on
      its next request) while the session that made the change stays
      alive (200); and deleting an account that actually has data
      attached — a movie play, an episode play, a rating, a watchlist
      entry, and a dropped show, seeded directly via SQL rather than a
      real TMDB lookup, since only the FK cascade was under test —
      removes the user row and every one of those rows cleanly (0 left
      in each table afterward) while leaving the shared `movies`/`shows`
      rows themselves untouched, confirming the cascade is scoped to the
      user and doesn't reach into shared library data.

- [x] **Admin UI for managing user accounts** (2026-09-02 21:59 added,
      M4'd 2026-09-02, done 2026-09-03) — M4\
      There was no admin-facing view of an instance's users at all: the
      `admin`/`user` split (`packages/db/src/schema.ts`'s `userRoleEnum`)
      only ever got set once, on the very first account at setup
      (`routes/setup.ts`), with no route or page to list other users, see
      their role or last login, promote/demote, revoke their sessions, or
      delete an account other than your own (`DeleteAccountCard.tsx` was
      self-service only).\
      Shipped as a new top-level `/admin` page (sidebar, admin-only,
      `AdminRoute.tsx`), backed by `apps/api/src/routes/admin-users.ts`
      (`requireAdmin`-gated throughout, mirroring `routes/invites.ts`'s
      shape): list every user (role, last login, email-verified, MFA-
      confirmed, session count), promote/demote, view and revoke a user's
      sessions individually or all at once, trigger a password-reset
      email (reuses `POST /auth/forgot-password`'s own token+send pair —
      an admin never sets or sees another user's password directly), or
      delete an account. A new nullable `users.last_login_at` column
      backs "last login", stamped once inside `createSession()`
      (`lib/session.ts`) rather than at each of its four call sites, so a
      future login path can't forget it, and correctly *not* stamped by
      an MFA challenge that never completes (no session is created for
      that branch).\
      The old blanket "admins can't delete themselves" rule on
      `DELETE /auth/me` was replaced by a real invariant instead of just
      building the new admin routes alongside it: `lib/admins.ts`'s
      `assertNotLastAdmin`, shared by both the self-service delete route
      and the new admin promote/delete routes, enforced inside a
      `SELECT ... FOR UPDATE` transaction so two concurrent demotions
      can't race past each other and leave zero admins (same reasoning as
      the invite double-redemption fix). Deleting your own account
      through the admin route is refused (400) — that stays
      `DELETE /auth/me`'s job, since it re-proves your password and typed
      email, which the admin route doesn't. `login_attempts` (keyed by
      email, no FK to `users`) is now cleared explicitly on delete too,
      closing a small pre-existing gap where a lockout could outlive the
      account and apply to whoever next registered that address.\
      Two things named in review but deliberately left for later, logged
      as their own TODO.md items: `webhook_account_links.userId` is
      nullable but still `ON DELETE cascade` (arguably should be
      `SET NULL`, reverting to the normal "seen, not yet linked" state
      instead of destroying the whole detected-account mapping), and
      there's no way to show another user's uploaded avatar on the admin
      list (`Avatar.tsx`/`GET /auth/me/avatar` only ever serve the
      caller's own image) — every row falls back to the generated-
      initials avatar instead.

- [x] **An "owner" role, immune to demotion/removal by other admins**
      (2026-09-03 11:03 added, M4'd 2026-09-03, done 2026-09-03) — M4\
      Flagged by James while the admin user-management work above was
      still fresh: `lib/admins.ts`'s `assertNotLastAdmin` stops an
      instance ever reaching *zero* admins, but nothing stopped a rogue
      or compromised admin from demoting every *other* admin down to
      `user` one at a time (each individual demotion legal on its own)
      and ending up sole admin, fully within the rules as they stood.\
      Fixed with a third role, `owner`, exactly one at a time.
      `PATCH`/`DELETE /admin/users/{id}` (`routes/admin-users.ts`) both
      refuse outright the moment the target is the owner, regardless of
      who's asking, including the owner acting on themselves; a new
      `updateUserRoleRequestSchema` can't even express `role: 'owner'`
      in the request body. The role only ever moves via a new
      self-service `POST /auth/me/transfer-ownership`
      (`routes/auth.ts`), gated by a new `requireOwner` middleware
      (stricter than `requireAdmin`), re-proving the caller's password
      and requiring the target to already be an admin (decided: not any
      user, a safety rail against handing ultimate control to someone
      never even trusted with admin access). The transfer demotes the
      outgoing owner to a plain admin in the same atomic, row-locked
      transaction, so there is always exactly one owner. `owner` counts
      as `admin` everywhere `requireAdmin` already gated (a new
      `isAdminRole()` helper, `packages/shared/src/schemas/common.ts`) —
      a repo-wide grep found four web-side literals
      (`AdminRoute.tsx`, `Sidebar.tsx`, both of `SettingsPage.tsx`'s
      panel gates) that would otherwise have silently locked an owner
      out of the admin surface the moment one existed.\
      `POST /setup` now creates the very first account as owner, not a
      plain admin. Existing instances (dev and prod both already had an
      admin from before this shipped) needed a one-time backfill:
      `packages/db/src/seed.ts` promotes the oldest-created admin to
      owner if none exists yet, idempotent, running on every container
      start right after migrations. Deliberately not a second SQL
      migration: Postgres forbids using a just-added enum value (`ALTER
      TYPE ... ADD VALUE 'owner'`) within the same transaction that
      added it, and drizzle's migrator runs every pending migration
      file in one transaction, so the backfill has to happen afterward
      as a separate connection.\
      The owner can't delete their own account directly either
      (`DELETE /auth/me` now refuses when the caller is the owner) —
      they have to transfer ownership first, becoming a plain admin, at
      which point the ordinary last-admin-aware self-delete applies to
      them like anyone else. `assertNotLastAdmin` itself was widened to
      count `owner` alongside `admin`, which is a real behaviour change,
      not just defensive: an instance with one owner and one plain
      admin can now have that one admin demoted or deleted freely, since
      the owner alone is sufficient to administer the instance (this
      used to 400 as "last admin").\
      New `TransferOwnershipCard.tsx` on the Account page, visible only
      to the owner, right before Delete account — same "most
      consequential action last" placement `DeleteAccountCard.tsx`
      already documents. See [ADR 0007](adr/0007-security-posture.md)'s
      addendum for the full trust-model writeup, including the
      deliberate residual risk: whoever has access to the server the
      instance runs on can always reassign ownership with a direct
      database update if the sole owner's account is ever lost, the
      same trust boundary the rest of this ADR already draws for a
      self-hosted instance, not a gap needing a software recovery flow.

- [x] **Split the admin Users list into a summary list plus a per-user
      detail page** (2026-09-03 11:31 added, done 2026-09-03)\
      `UserRow.tsx` used to expand inline (`<details>`, local `open`
      state) to show a user's full session list, role control,
      password-reset button, and delete button, right inside the `/admin`
      list. James flagged this while the admin UI work was still fresh:
      inline expansion doesn't scale (a real session list alone can run
      to several rows, pushing every row below it around), it fought the
      still-open bulk-select TODO (a checkbox-driven list wants uniform
      rows, not ones that can balloon open), and it was the one list in
      this app with real per-item depth that didn't link to a detail page
      the way `/shows/:slug`/`/watchlists/:id` already do.\
      Split into `UserRow.tsx` (summary-only: avatar, name/email,
      role/MFA/verified badges, last login, wrapped in a `Link` to
      `/admin/users/{id}/{slug}` with a page-local `ChevronRightIcon`,
      same one-icon-per-file convention `SeasonDetailPage.tsx` already
      uses) and a new `AdminUserPage.tsx` holding everything the expanded
      row used to: `UserSessions.tsx`, the role `Select`/owner-locked
      label, the password-reset button, and `DeleteUserDialog.tsx` (now
      with an `onDeleted` callback so deleting a user from their own page
      navigates back to `/admin`, since the page it was showing no longer
      exists). A new `GET /admin/users/{id}` endpoint backs it, matching
      every other detail page in this app (`GET /library/shows/{slug}`,
      `GET /watchlists/{id}`) fetching its one item directly rather than
      filtering an already-fetched list. `PageTitleEffect.tsx` got the
      same dynamic-breadcrumb treatment as those other detail pages.\
      \
      The `{slug}` segment (James: "the guid is pretty user unfriendly")
      is `displayName` slugified client-side purely for readability
      (Stack Overflow/Jira-style) — never persisted, never checked for
      uniqueness, and ignored entirely when resolving the page, so a
      stale slug after a later display-name change never breaks a
      bookmarked or shared link; the bare `/admin/users/{id}` (no slug)
      still routes too, both for that reason and because `displayName`
      isn't guaranteed slug-safe (no collision suffixing, could be
      all-punctuation/emoji) the way a show/movie title is, so unlike
      `/shows/:slug` the id has to stay the real key. The transform
      itself moved from `apps/api/src/lib/slug.ts` into
      `packages/shared/src/slug.ts` so `apps/web` could reuse it, with
      the API re-exporting it for its existing importers.\
      Deliberately not added: a `Card` wrapper (every existing `Card`
      usage is an Account/Settings/Import `<details>` panel; detail pages
      in this app don't use `Card` at all) or a "back to Users" link (no
      existing detail page has one; the sidebar and browser back already
      cover it). The `Badge` component and the role-to-label mapping both
      moved out of `UserRow.tsx` into their own shared files
      (`components/admin/role-badge.tsx`, `lib/admin-role-labels.ts`) once
      two files needed them.

- [x] **`webhook_account_links.userId`'s delete cascade destroys the
      whole mapping row** (2026-09-03 added, done 2026-09-03)\
      Flagged during the "Admin UI for managing user accounts" entry
      above: `webhook_account_links.userId` is nullable and null already
      means "seen, not yet linked", but the column was still
      `ON DELETE cascade`, so deleting a user destroyed the whole
      detected-account mapping row (token, source, external account id,
      display name, first/last seen) instead of just reverting it to
      unlinked. This mattered specifically because the token owner and
      the linked user are deliberately different people (a household
      member redeems a one-time link code against a webhook token they
      don't own, `apps/api/src/lib/api-tokens.ts`): deleting that member
      cost the *token owner* their detected account's name and sighting
      history, not just the deleted user's own data.\
      Fixed by changing the FK to `ON DELETE set null`
      (`packages/db/src/schema.ts`, migration
      `0034_relax_webhook_link_user_cascades.sql`), reverting the row to
      the same unlinked state the self-service unlink route already
      writes by hand. No application code needed to change: every read
      site already branched on `userId` being null.\
      One related fix rode along in the same migration:
      `webhook_link_codes.usedBy` was already `ON DELETE set null`, which
      would have let a spent link code become redeemable again for the
      rest of its 7-day TTL the moment its redeemer was deleted (the
      redeem route only checks `usedBy IS NULL`). Flipped to
      `ON DELETE cascade` instead, so a spent code dies with its
      redeemer.

- [x] **`invites.usedBy`'s `set null` on delete makes a spent invite code
      reusable** (2026-09-03 added, done 2026-09-03)\
      Found live on dev.rwnd.tv while verifying the
      `webhook_account_links.userId` fix above: registered a throwaway
      user with a fresh invite code, deleted that user through `/admin`,
      and the invite flipped from "Used" back to "Pending" in
      Settings > Invites — `POST /auth/register`'s claim query gated
      purely on `isNull(invites.usedBy)`, and that column is
      `ON DELETE set null`, so deleting the redeemer silently revived
      the code for the rest of its 7-day TTL.\
      Unlike the webhook-link fix, reverting to "unused" isn't the right
      behaviour here — an invite must stay dead once redeemed, full
      stop. Fixed by adding an independent `invites.usedAt` timestamp
      (migration `0035_add_invites_used_at.sql`), set alongside `usedBy`
      at redemption and never touched by any FK, matching the exact
      precedent already in this schema for the same problem:
      `userRecoveryCodes.usedAt`, whose own doc comment already said
      "same reasoning as `invites`' `usedBy` over an outright delete."
      The registration claim query and `GET /invites`'s pending/used/
      expired status both switched to gating on `usedAt`; `usedBy` stays
      as attribution only. A grep for the same "nullable FK doubles as
      the used-flag" shape elsewhere in the schema turned up nothing
      else at risk: `password_reset_tokens`/`email_verification_tokens`/
      `email_change_tokens`/`mfa_challenges` all delete their row
      outright on redemption instead of nulling a column.

- [x] **Admin user list has no per-user avatars** (2026-09-03 added, done
      2026-09-03)\
      Flagged during the "Admin UI for managing user accounts" entry
      above: `/admin`'s user list and `/admin/users/{id}` detail page both
      forced the coloured-initials fallback for every row
      (`{ ...user, avatarUpdatedAt: null }` in `UserRow.tsx`/
      `AdminUserPage.tsx`), even for a user with a real uploaded photo —
      `Avatar.tsx` was hardwired to `GET /auth/me/avatar`, which only ever
      serves the *caller's own* image.\
      Fixed with a new admin-only `GET /admin/users/{id}/avatar` (plain
      Hono route, same reasoning as `GET /auth/me/avatar` itself: a
      raw-binary response doesn't fit the typed-JSON `.openapi()`
      convention), and `avatarUpdatedAt` added to `adminUserSummarySchema`
      so the client knows whether to request an image at all.
      `Avatar.tsx` gained an optional `avatarUrl` builder prop (default:
      `api.auth.avatarUrl`, unchanged for its two self-avatar callers,
      Sidebar.tsx/ProfileCard.tsx) so `UserRow.tsx`/`AdminUserPage.tsx`
      can point it at the new route instead of forcing the fallback.

- [x] **Search, filters, and sort on the admin Users list** (2026-09-03
      11:24 added, done 2026-09-03)\
      `/admin`'s Users panel was a flat, unsorted-by-choice list; James
      asked for the same treatment the Shows/Movies galleries already have
      (text filter, facet filters, remembered sort), scaled to what a user
      list actually needs rather than a literal copy: search by display
      name or email, filter by role/MFA/email-verified, sort by name,
      role, last login, or created. All client-side against the existing
      flat `GET /admin/users` response — no API change, same "already in
      memory, no pagination" situation as the galleries.\
      Reused the gallery pattern directly, not a scaled-down substitute:
      `LibraryControls.tsx` (already generic, already used outside
      `components/library/` by HistoryPage.tsx) for the search box + sort
      dropdown, a "Filters…" button expanding a `FiltersPanel.tsx` card
      with one collapsible `*FilterPanel.tsx` section per facet
      (`RoleFilterPanel`/`MfaFilterPanel`/`VerifiedFilterPanel`, new,
      modelled on `StatusFilterPanel`/`DroppedFilterPanel`) plus a Reset
      button, `useSortCookie.ts`/`useGenreFilterCookie.ts` for
      persistence, and the `Intl.Collator`/nulls-sort-last-in-both-
      directions comparator conventions from `library-filter.ts` (whose
      `foldForSearch` got exported and reused rather than duplicated).
      New pure-function module `lib/admin-user-filter.ts` mirrors
      `library-filter.ts`'s own shape for the same reason: the only
      non-trivial logic here worth unit-testing in isolation.\
      First attempt put the three facets inline as `<Select>`s in the
      controls row instead of behind the "Filters…" button, reasoning
      that 3 simple facets didn't need hiding the way the galleries'
      7+ do — reverted same day once tried live: three extra dropdowns
      plus the search box and sort dropdown overflowed `LibraryControls`'
      single flex row, wrapping awkwardly and squeezing the search box
      (James, 2026-09-03). The collapsible panel isn't just for hiding
      facets, it's what keeps the always-visible row narrow regardless of
      facet count. Role filter (`RoleFilterPanel`, include/exclude per
      value like `StatusFilterPanel`) offers all three real roles
      (admin/user/owner), not just the two the TODO text originally
      named — written before the owner role shipped the same day;
      without a real Owner option the sole owner would need arbitrary
      bucketing into another role whenever a role filter was active.\
      One real bug caught by the new tests, not the type checker: `useSortCookie`
      reads/writes actual `document.cookie`, which jsdom doesn't reset
      between tests in the same file — a filter chosen in one test was
      leaking into the next one's initial render. Fixed with an explicit
      cookie-clearing `beforeEach` in `UsersPanel.test.tsx`, the first test
      file in this codebase to exercise `useSortCookie` more than once per
      file.

- [x] **Bulk select/actions on the admin Users list** (2026-09-03 11:26
      added, M4'd 2026-09-04, done 2026-09-04; M4)\
      All four actions James asked for shipped in one pass rather than the
      "at minimum" three: mass delete, mass password reset, mass session
      revoke, and mass promote/demote. A client-side loop
      (`lib/bulk-action.ts#runBulkAction`, `Promise.allSettled`) over the
      existing single-item `routes/admin-users.ts` calls, not a new bulk
      API route or schema — the single-item routes already carry every
      per-account refusal (owner immunity, last-admin, no local
      credential) a batch needs to report individually.\
      **Self-exclusion, decided broader than just delete.** The acting
      admin's own row can never be selected for *any* bulk action, not
      only delete (which the API already refused): revoking your own
      sessions or demoting yourself mid-batch is a footgun the single-item
      pages never had to worry about. The owner's row is deliberately
      *not* pre-filtered out of selection, though — a bulk action against
      the owner just fails per-row through the existing API guards and
      shows up in the partial-failure report, rather than duplicating
      owner-detection in five places.\
      **New `UserBulkActions.tsx`**, not inlined into `UsersPanel.tsx` the
      way `HistoryPage.tsx` inlines its one bulk mutation: this needed five
      mutations, a confirm dialog, a partial-failure report, and an SMTP
      gate, and inlining would have roughly doubled `UsersPanel.tsx` and
      buried the filter/sort logic it exists for.
      `UsersPanel.tsx` owns *what is ticked* (a `Set<string>` of selected
      ids, a "Select all" checkbox with real tri-state `indeterminate`
      support, self-exclusion); `UserBulkActions.tsx` owns *what happens
      to it*. Selection is deliberately derived from the full unfiltered
      `data.users` rather than pruned against the active filter's view —
      typing in the filter box to find the next person to tick is the
      likeliest way anyone builds a multi-row selection, and pruning
      against the filtered view would silently drop earlier picks the
      moment the filter changes. A row hidden by the current filter but
      still selected shows up as "N hidden by the current filter" in the
      action bar rather than disappearing invisibly.\
      Delete/promote/demote confirm via a `Dialog` (matching each
      action's own single-item precedent on `AdminUserPage.tsx`); password
      reset and session revoke fire straight from the bar, also matching
      their single-item precedents. Bulk delete doesn't reuse
      `DeleteUserDialog.tsx`'s type-the-email confirmation (no single email
      for N accounts) — a plain title plus a listed-names body instead,
      matching `WatchHistoryTable.tsx`'s own bulk-delete confirm shape.\
      The partial-failure report ("3 of 4 accounts deleted", with an
      expandable "1 refused" naming the account and the exact API error)
      is a new inline `<details>` pattern adapted from
      `ImportProgress.tsx`'s `FailureItems` — no toast/snackbar system
      exists anywhere in this app, and this didn't introduce one. Refused
      accounts stay selected after a batch (so they're readable against
      their row and easy to retry); successes drop out, the opposite of
      `HistoryPage.tsx`'s unconditional clear-on-success, since a partial
      failure is the whole reason this exists. Every bar trigger disables
      while a batch is in flight, both to stop two overlapping batches from
      a rage-click and to freeze row checkboxes mid-action.\
      **Verified**: `lib/bulk-action.test.ts` (5 tests, including one that
      specifically catches an index-to-item mispairing regression in the
      `Promise.allSettled` zip), a new `UserBulkActions.test.tsx` (10
      tests covering every action's success and partial-failure path, the
      SMTP gate, cancel, and the in-flight lockout), and `UsersPanel.test.tsx`
      extended with 6 selection-layer tests (self-exclusion,
      select-all-minus-self, selection surviving a filter change,
      indeterminate state, the bar's appear/Clear behaviour, and the
      busy-freeze). `pnpm lint`/`format:check`/`typecheck` clean, full
      `apps/web` suite (130 tests) run.

- [x] **Explain invite-only mode on the Create an account screen** (2026-09-16 added, done 2026-09-22, archived 2026-09-23 having been missed by the M6 reconciliation)

      James, 2026-09-16: the screen was opaque when `registrationMode`
      is `'invite'` - the invite code `Field` had no surrounding copy
      explaining why it's there or where to get a code. Shipped as part
      of the M6 quick-fix polish batch (`da02000`): added explanatory
      copy above the invite-code field, following `register.closed`/
      `register.emailNotConfigured`'s existing pattern for the other two
      gated states on the same page, and wove in `settings.adminEmail`
      when set (its own schema doc comment already cited this as the
      intended use).

## Import

- [x] **Build ZIP-upload import from Trakt's own "Export now" file** (2026-08-24 22:50 added, investigated 2026-08-24, done 2026-08-25) — M2\
      James's idea, from researching Trakt's free-vs-VIP situation:
      Settings > Data > "Export now" on trakt.tv gives any account
      (free or VIP) a ZIP of separate JSON files, no API/OAuth connection
      needed. Real motivation, not just convenience: Trakt's 2026
      "Community App" policy caps free accounts at _one_ connected
      third-party OAuth app at a time — a free user who already has a
      different Trakt-connected app (a Plex scrobbler, Kodi plugin, etc.)
      can't also OAuth-connect rwnd.tv's importer without disconnecting it
      first or paying for VIP. A file-upload import sidesteps that
      entirely.\
      **Scoped deliberately in two passes** rather than guessing at
      unverified shapes: the first investigation (James's own export,
      11,261 history items) found the per-type ratings files and the
      watchlist file empty (James hadn't used either Trakt feature), so
      the first build shipped history + dropped shows only, verified
      against that real data, with ratings/watchlist explicitly deferred
      rather than built against a guessed shape. James then added real
      ratings and watchlist entries on trakt.tv and re-exported; that
      second export confirmed the ratings/watchlist files match
      `TraktRatingItem`/`TraktWatchlistItem` field-for-field (plus a few
      harmless extra fields — `rank`, `id`, `notes`, `my_rating` on
      watchlist entries — already ignored, same convention as history's
      extra `plex`/`aired_episodes` fields), so ratings/watchlist support
      was added the same session.\
      **Architecture**: refactored the OAuth importer
      (`apps/api/src/import/trakt.ts`) so its paging/matching engine
      (`runImportJob`) is shared between both entry points rather than
      duplicated — `runTraktImport` (OAuth) and the new
      `runTraktZipImport` each only supply a `PageFetcher` (Trakt API
      pages vs. slices of an already-parsed export), while dedup,
      backfill, and failure tracking are identical either way. New
      `apps/api/src/import/trakt-zip-parse.ts` unzips the export (via
      `fflate`) and concatenates the numbered `watched-history-*.json`
      shards plus the four ratings files. New plain (non-`.openapi()`)
      route `POST /import/trakt/zip` (multipart upload, same convention as
      `PUT /auth/me/avatar`) — deliberately not gated behind
      `requireTraktConfigured`, since the whole point is working without
      an OAuth app configured on the instance at all. `import_jobs.source`
      gained a `trakt_zip` enum value (migration 0019) so
      `apps/api/src/index.ts`'s server-restart job recovery can tell the
      two apart: an OAuth job resumes from its Trakt-side cursor as
      before, but a ZIP job caught `running` mid-flight is marked
      `failed` (asking the user to re-upload) rather than resumed, since
      the parsed export only ever lived in that one request's memory, not
      persisted anywhere.\
      **UI**: `TraktZipImportCard.tsx` added alongside the existing
      `TraktConnectCard.tsx` on `ImportPage.tsx`, shown even when
      `!traktConfigured`. James asked for the two cards to read as
      consistent, parallel options rather than differently-shaped UI —
      final shape: each card leads with a description, then an unlabeled
      "set up the source" step (Connect account / Choose file), then a
      divider, then a "Start an import" step with matching phrasing
      ("Choose what to bring in from Trakt"/"...from the file. Re-running
      an import is safe — it won't create duplicates.") and the same four
      checkboxes where applicable. The file card's "Start an import" step
      stays hidden until a file is actually chosen, matching the OAuth
      card's own "hidden until connected" behaviour.\
      **Verified against real data, twice**, via a throwaway account on
      `dev.rwnd.tv` each time (never against James's own real account
      data) — first pass: 11,410 real items (11,261 history + 149
      dropped), 11,392 imported, 16 genuine failures, ~3m15s; second pass
      (ratings/watchlist added): 11,426 items, all 7 real episode ratings
      and all 5 real watchlist entries landed correctly (checked directly
      via `psql`). Full 255-test API suite passing throughout, including
      8 new ZIP-specific tests (success, malformed/missing file, size
      cap, 409-on-concurrent-job, idempotent re-upload, include toggles,
      cross-user access). Each throwaway test account was deleted by
      James afterward, since importing his real data into a scratch
      account for testing purposes isn't something to leave lying
      around.\
      **Found along the way, both now documented rather than fixed**:
      (1) Trakt's dropped-shows data can be _season-level_, not just
      whole-show (e.g. hiding just one season of "Doctor Who" separately
      from another) — `droppedShows`'s schema has no per-season concept,
      so these report cleanly as "Season-level entries are not yet
      supported" failures rather than crashing or misapplying; fixing the
      misleading old wording ("...ratings/watchlist entries...", from
      when `matchTraktMediaItem` only served those two phases) was a
      quick follow-up once the dropped phase started hitting the same
      code path. (2) Comparing the same real Trakt account's dropped-show
      count between the OAuth path (99 shows) and the ZIP path (138
      shows, on a fresh account, re-confirmed with a second live OAuth
      re-import an hour later — still 99, ruling out a timing artifact)
      surfaced that the live `GET /users/hidden/dropped` endpoint silently
      omits a large, stable set of genuinely-still-dropped shows. A web
      search turned up a Trakt forum thread reporting the exact same
      behaviour (reproduced live by another user, staff-acknowledged,
      still unresolved as of its last reply) — confirmed as an external,
      unfixed Trakt API bug rather than anything on rwnd.tv's side, so
      left as a documented limitation rather than something to work
      around.

## Backups

- [x] **Automatic, scheduled backup of the entire database** (2026-09-06
      added; M4, done 2026-09-09)      A daily in-process `pg_dump`, gzipped, keeping the newest 7, gated on a
      new `DATABASE_BACKUP_DIR`. Follows the `scheduleWebhookRetention` shape
      exactly: pure worker plus a scheduler called only from `index.ts`, never
      `createApp()`. Full reasoning in
      [ADR 0008](adr/0008-database-backups.md).

      The item left five questions open; all five are now answered there. The
      deciding one was James's requirement that a backup from an older
      container restore onto a newer one, which killed the data-only
      `COPY ... TO STDOUT` route the item leaned towards. That route was
      checked seriously rather than dismissed (it is genuinely reachable via
      `db.$client`, and this schema has no sequences at all, removing the
      classic footgun), but a data-only dump carries no schema to restore
      first, the `watchlists`/`watchlist_items` FK cycle has no topological
      restore order over non-deferrable constraints, and the restore runbook
      would have got worse rather than better. `pg_dump` composes with the
      migration system instead: restore the old schema, start the new image,
      migrations carry it forward. Recorded so it is not re-litigated.

      One real bug was caught during implementation, by the round-trip test
      rather than by review: `pg_dump` 17+ emits `SET transaction_timeout`,
      which a Postgres 16 server rejects, so a newer client silently produces
      dumps that fail to restore into an older server. The first draft
      bundled only the newest client and would have shipped exactly that. The
      image now bundles clients for 16, 17 and 18 and probes
      `server_version_num` to pick the matching one. CI's client is pinned to
      16 to match its own `postgres:16-alpine` service, since an unpinned one
      would break the same way whenever the runner image moves.

- [x] **Admin interface for the instance's automatic database backups**
      (2026-09-09 added, done 2026-09-10)

      Read-only status for the scheduled `pg_dump` job (see the entry above):
      `GET /admin/database-backups` (`apps/api/src/routes/
      admin-database-backups.ts`), surfaced as a panel on `/admin`
      (`DatabaseBackupsPanel.tsx`) showing the last backup's time and size,
      how many dumps are currently retained against the module's keep-count
      constant, the schedule, and the last run's outcome (so a failure is
      visible even when no file was written).

      Reads the backup directory directly rather than a database table, the
      same way `GET /backups`'s per-user feature already does, so this
      needed no migration. The last run's outcome lives in memory only,
      populated by `scheduleDatabaseBackup`'s existing `.then`/`.catch`, and
      resets on restart (accepted: a pass runs immediately on boot). No
      `databaseBackupsConfigured` flag was added to the public
      `instanceSettingsSchema`, unlike the `*Configured` pattern this item
      originally proposed: the panel stays visible and explains itself when
      `DATABASE_BACKUP_DIR` is unset instead of hiding, following the same
      "explain, don't disappear" convention already used on
      `AdminUserPage.tsx`'s Role/Delete-account panels, so nothing needed
      deciding before the admin-only route is even reachable.

      A manual "back up now" button, and whether the interval/retention
      should become editable, were both left open on purpose; see the
      follow-up logged under Backups in `docs/TODO.md`.

- [x] **Tiered, admin-editable retention for the automatic database backup,
      plus a restore-instructions link** (2026-09-10 added, done 2026-09-10)

      Follow-up to the read-only status panel above, same day. James asked
      to make the job's schedule editable, then refined that into a real
      GFS-style (grandfather-father-son) policy: daily backups kept at daily
      granularity for a while, thinning to weekly then monthly as they age,
      each window's length independently admin-editable down to 0 (which
      skips that tier) so "just daily backups, kept for a year" is
      expressible alongside the 7-day/4-week/12-month default.

      `selectDumpsToKeep` (`apps/api/src/lib/database-backup.ts`) replaced
      the flat `KEEP_COUNT = 7`: a pure function, unit-tested directly with
      fabricated dump lists and a fixed clock
      (`database-backup-retention.test.ts`), independent of the
      `pg_dump`-dependent tests that skip on Windows. The three tier values
      live on `instance_settings` (migration
      `0041_add_database_backup_retention_tiers.sql`), read fresh by
      `runDatabaseBackup` on every run, so a change takes effect on the next
      scheduled run with no scheduler-rescheduling machinery needed. New
      `PATCH /admin/database-backups` persists them via an upsert (same
      reasoning as `PATCH /settings`: the singleton row isn't guaranteed to
      exist, including inside the test suite's own `resetDb()` truncation,
      which caught a first draft that used a plain `update` and silently
      dropped every write in tests).

      The backup cadence itself (24h) stayed a fixed, non-editable constant:
      the tiers only make sense against a steady daily cadence.

      Also added, from the same conversation: James pushed back on ADR
      0008's "restore stays manual... automating it would add risk without
      adding value" line, reading it as a decision attributed to him it
      wasn't. Clarified it's the ADR's own unattributed reasoning, not a
      quote, and recorded his disagreement in the ADR rather than silently
      acting on or ignoring it. Landed a small compromise: the panel links
      out to the Restoring section of `docs/self-hosting.md` rather than
      building restore automation, which stays open as its own follow-up.

- [x] **Cross-process concurrent-run guard on the scheduled database backup**
      (2026-09-14 added, M4 review Stage 3, done 2026-09-17)

      `runDatabaseBackup` (`apps/api/src/lib/database-backup.ts`) now takes
      an exclusive lock (`rwnd-backup.lock`, `open(path, 'wx')`, atomic at
      the filesystem level) before dumping and releases it in a `finally`,
      closing the narrow-but-real corruption window two overlapping runs
      could hit: identical same-second `.partial` filenames
      (`timestampName`'s per-second resolution) racing on
      `createWriteStream`'s default truncating `'w'` flag. A lock found
      older than 6 hours is treated as left over from a crashed run and
      cleared before retrying (bounded to 5 attempts, then treated as
      genuinely still running). A new `BackupAlreadyRunningError` lets
      callers distinguish "already running" from a real failure;
      `scheduleDatabaseBackup` logs it as a skip rather than an error.

      Chose the lock-file approach over the other option the TODO item
      named (a randomized `.partial` suffix): that would only have stopped
      two runs corrupting each other, not stopped them both running at
      all, which would have reintroduced something close to the
      two-backups-per-day symptom fixed the same week and given the manual
      "back up now" button below no way to say "a backup is already
      running."

      Verified against a real `pg_dump` in a Linux container (the whole
      suite skips `pg_dump`-dependent tests on Windows): refuses a
      concurrent run, clears a stale lock, and releases the lock on both
      success and failure paths.

- [x] **Manual "back up now" button for the automatic database backup**
      (2026-09-09 added, narrowed 2026-09-10 x2, split from restore
      automation 2026-09-16, done 2026-09-17)

      `POST /admin/database-backups/run` (admin only) triggers an immediate
      pass via the same `runAndRecordDatabaseBackup` helper the scheduler
      now shares (extracted so both paths write the same `lastRun`/console
      log shape), reusing the concurrent-run guard above rather than
      needing its own. Rate-limited separately from that guard, 5/hour per
      admin (`rateLimit`, keyed by user id rather than IP, since two admins
      behind the same IP shouldn't share one budget) - the guard alone
      stops two runs *overlapping*, not an admin mashing the button in
      quick succession.

      A generic failure (e.g. a `pg_dump` version mismatch) still comes
      back as `200` with `lastRun.status: 'failed'`, the same shape a
      scheduled failure produces, rather than a distinct error response;
      only "already running" (409, from the guard) and "not configured"
      (409, `DATABASE_BACKUP_DIR` unset) get their own status codes.
      `DatabaseBackupsPanel.tsx` gained a "Back up now" button (same
      transient-confirmation pattern as `AdminUserPage.tsx`'s
      "Send password reset").

      Caught a real, pre-existing bug while adding tests that (unlike
      `database-backup.test.ts`) aren't gated behind a real `pg_dump` being
      installed: `runDatabaseBackup`'s `exited` promise could become an
      unhandled rejection when `spawn()` failed outright (e.g. `pg_dump`
      missing entirely) and the `pipeline()` branch threw first, orphaning
      `exited`'s own rejection. Never exercised before on a machine without
      `pg_dump`, since the entire backup suite skips there. Fixed with an
      immediate no-op `.catch()` on creation.

      Restore automation stays a separate, unscheduled item (see
      `docs/TODO.md`) - not a quick follow-on to this button, per
      [ADR 0008](adr/0008-database-backups.md) and James's recorded
      disagreement with it.

- [x] **Reword the daily retention field to "Keep one backup per day for
      (days)", and make the daily tier actually behave that way**
      (2026-09-17 added, done 2026-09-17)

      `admin.databaseBackups.dailyRetentionDays` previously read "Keep every
      backup for (days)" - literally accurate, since `selectDumpsToKeep`'s
      daily tier (`apps/api/src/lib/database-backup.ts`) kept every dump
      younger than `dailyRetentionDays` outright, unlike the weekly/monthly
      tiers in the same function, which already bucketed by period and kept
      only the newest per bucket. Surfaced same-day as a real gap, not just
      a wording nit: both dev and prod had accumulated several same-day
      duplicate backups each (restarts, and the new manual "back up now"
      button) that this tier was retaining every one of, pruned by hand
      (see the two archive entries above) rather than by the policy itself.

      James confirmed (asked rather than assumed, given the TODO explicitly
      flagged it as a decision) he wanted the label change paired with a
      matching behavior fix, not a cosmetic-only rename. `selectDumpsToKeep`
      now buckets the daily tier the same way as the weekly/monthly ones,
      keyed by UTC calendar day (`createdAt.toISOString().slice(0, 10)`,
      this codebase's existing idiom for a UTC day key) instead of a
      week/month index - only the newest dump per day survives within the
      window. Confirmed live in a real test run: two manual triggers landing
      in the same second both wrote real dumps, and the second one's log
      line reported pruning the first (`pruned 1 older dump(s)`).

      Labels updated in both locale files; `docs/self-hosting.md` and
      [ADR 0008](adr/0008-database-backups.md) updated to match (an
      addendum, not a rewrite of the 2026-09-10 record). New unit test
      covers the same-UTC-day-duplicate case directly; all other
      `selectDumpsToKeep` cases were already on distinct UTC days and were
      unaffected.

- [x] **Show what actually changed in the backup Diff dialog**
      (2026-09-06 added, done 2026-09-17)

      The per-user JSON backup/restore feature (`BACKUP_DIR`, Settings >
      Database panel), not the whole-database `pg_dump` feature the rest of
      this section covers. Its Diff dialog previously showed only a
      per-category count ("1 added, 1 removed"); `computeBackupDiff`
      (`apps/api/src/backup/diff.ts`) already knew exactly which entries
      changed via `multisetDiff`'s internal multiset matching but discarded
      the entries themselves, keeping only counts.

      `multisetDiff` now returns the surviving entry objects instead of
      just counts (same matching logic, a queue per key instead of a
      count per key). Each category's added/removed entries are described
      as structured `{date, time, title, episode, suffix}` objects
      (`BackupDiff` in `packages/shared/src/schemas/backups.ts` gained
      `addedItems`/`removedItems`) rather than one pre-formatted string, so
      the frontend can truncate a long title with an ellipsis without ever
      hiding the season/episode number that actually disambiguates it.

      `DatabasePanel.tsx`'s Diff dialog went through several follow-up
      rounds after the initial per-category `<details>` list: a
      per-category icon (duplicated from `ActivityTile.tsx`'s
      `KIND_ICONS`), dropping episode titles (`S01E01` alone is enough to
      identify one), then a full redesign merging every category's
      added/removed entries into one chronologically-sorted,
      independently-scrollable list, each row led by a colored `+`/`-` and
      its category icon, so the dialog's title, summary counts, and Close
      button stay visible regardless of how long the list gets. New
      `DatabasePanel.test.tsx` (the component had no test coverage at all
      before this) and a new `apps/api/src/backup/diff.test.ts` for
      `multisetDiff`'s matching logic directly.

      Live verification on dev.rwnd.tv after the redesign surfaced a real,
      separate bug: the dropped-shows category diffed the raw
      `dropped_shows` row rather than its *effective* dropped state
      (`manualDropped ?? traktDropped ?? false`), so a manual "keep
      watching" override being reapplied - re-stamping its own timestamp
      with no actual change to whether the show was dropped - showed up as
      a spurious drop/undrop pair with a misleading Trakt-drop-looking
      date. Fixed by filtering both sides to effectively-dropped rows and
      keying/describing each entry by that effective state instead of the
      raw row, matching the same rule the activity feed's `droppedBranch()`
      already used.

- [x] **Investigate: two database backups being written per day, not one** (2026-09-16 added, root-caused and fixed 2026-09-16, verified 2026-09-20)

      James, 2026-09-16: seeing two backup dumps land per calendar day
      instead of the expected one. Root-caused against real prod backup
      timestamps: `scheduleDatabaseBackup` (`apps/api/src/lib/database-backup.ts`)
      takes an immediate pass on every boot, then re-anchors its 24h
      `setInterval` to that boot time - so any restart landing on the same
      calendar day as the previous scheduled backup (a redeploy, a
      crash-and-restart) produced a second dump that day, with the clock
      staying shifted from then on instead of settling back onto a fixed
      time.

      Fixed by anchoring the recurring pass to a fixed wall-clock hour
      (`BACKUP_HOUR_UTC`, 03:00 UTC) via a `setTimeout` to the next
      occurrence before starting the 24h `setInterval`, rather than the
      interval running blind from process-start time. The immediate
      on-boot dump is unchanged (still catches config errors early), so a
      mid-day restart still produces its own dump that day, but the
      *recurring* schedule no longer drifts with it.

      Verified against both instances' real backup directories
      (`/pool/docker/rwnd-tv/db-backups/` and
      `/pool/docker/rwnd-tv-dev/db-backups/` on home-server) over the five
      days since the fix landed (2026-09-16 through 2026-09-20, including
      dev/prod redeploys on 2026-09-17 and 2026-09-20 that shifted the
      dump's time-of-day): exactly one dump per calendar day on both
      instances throughout, no same-day duplicates even across restarts.

- [x] **Per-user backup Diff dialog's `findByRef` was O(entries x library size)** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      `apps/api/src/backup/diff.ts`'s `findByRef` did a linear `Array.find`
      over `file.movies`/`file.shows`, called once per diff entry (every
      added/removed watch, rating, watchlist item, dropped show) via
      `mediaRefParts`/`describeDroppedShow`, scaling multiplicatively with
      both entry count and library size. Fixed in commit `0293659`
      ("Replace backup diff's O(n×m) findByRef with an O(1) Map lookup"):
      a new `indexByRef()` builds a `BackupRefIndex` Map keyed by
      `` `${source}:${externalId}` `` once per file, making each lookup
      O(1).

- [x] **Restore automation for the automatic database backup** (2026-09-09 added, narrowed 2026-09-10 x2, split from the "back up now" button 2026-09-16, scoped into M6 2026-09-22, done 2026-09-23, archived 2026-09-23 having been missed by the M6 reconciliation)

      Reverses [ADR 0008](adr/0008-database-backups.md)'s "restore stays
      manual" call, which had already recorded James's 2026-09-10
      disagreement as an open question. M6 design research found the
      obvious in-process approach (an admin route that drops and
      recreates the schema, then restarts) has real holes: Drizzle's
      migrations table lives in its own `drizzle` schema, not `public`,
      so dropping only `public` either fails the restore outright or
      silently desyncs the migration history; and a drop-then-restore
      split across two transactions can leave the database empty if the
      restore step fails partway.

      Shipped (commit `a2a8d8e`) as an entrypoint-driven, marker-file
      mediated design instead: `POST /admin/database-backups/{file}/
      restore` (`requireOwner` + typed confirmation + password re-proof,
      matching `transfer-ownership`'s bar) validates and writes a marker
      file, then exits; `docker-entrypoint.sh` performs the actual
      drop-and-restore as one atomic `psql --single-transaction`,
      before migrations run, once the app's own connection pool is
      already gone. Every restore takes an automatic pre-restore
      snapshot first, itself restorable as a one-click undo.

      **Verified live on dev.rwnd.tv, not just via automated tests**: a
      real restore plus its own undo, a truncated/corrupt dump rejected
      before anything restarted, and a dump that passes preflight but
      fails mid-transaction rolling back with all 4 real users' data
      checked intact (not just the owner's). Caught and fixed 2 real
      bugs this way that no test suite had: a `readline`/zlib
      error-propagation gap that could crash the restore process on a
      corrupt file (readline re-emits its input stream's own 'error' on
      itself, so a listener on the gunzip stream alone isn't enough),
      and a broken-pipe error masking psql's real failure message behind
      a useless "write EPIPE" (psql exiting on a bad statement closes
      its stdin before the write finishes; fixed by only letting the
      pipe error win when the exit code is actually 0).

      The M6 milestone-wide code review (see `docs/ROADMAP.md`'s M6
      entry) later found and fixed 3 more bugs in this same mechanism: a
      leftover `.attempted` marker could overwrite an already-successful
      restore's result as `failed`; a failed pre-restore snapshot could
      report a filename that was never written; and a lock race let the
      scheduled backup start inside the restore route's exit delay.

## Self-hosting & deployment

- [x] **`docker-compose.yml` never passes through `TVDB_API_KEY`/`TVDB_PIN`/`ENVIRONMENT_LABEL`** (2026-08-26 added, done 2026-08-26) — M3\
      `.env.example` and `docs/self-hosting.md`'s config table both
      documented these as real options, but the self-hoster-facing
      `docker-compose.yml`'s `app` service `environment:` block only
      wired `DATABASE_URL`, `TMDB_API_KEY`, `COOKIE_SECURE`, `TRAKT_*`,
      `SMTP_*`, and `APP_URL` through to the container — a self-hoster
      who set `TVDB_API_KEY` in `.env` and ran `docker compose up` got
      nothing, no error anywhere. Fix: added the three missing lines,
      same `${VAR:-}` pattern already used for the other optional vars.
      Validated with `docker compose config` against a dummy `.env` —
      all three now resolve correctly in the rendered config.
- [x] **Further container hardening: image signing + read-only root filesystem** (2026-08-29 added, done 2026-08-29)\
      Both pieces deferred from the same day's security review. Signing:
      `release.yml` now installs cosign and signs the published image by
      digest with GitHub OIDC keyless signing (Fulcio cert + Rekor
      transparency log, no key to manage) right after the push step, so
      every tag pointing at that digest — `edge`, a semver tag, `latest`
      — is covered by one signature; verification command left in a
      comment on the step. Read-only root: audited every filesystem write
      `apps/api` makes before flipping it — only `backups.ts`'s
      `mkdir`/`writeFile` under the optional `BACKUP_DIR` bind mount (a
      volume, unaffected by `read_only`) and the `migrate.ts`/`seed.ts`
      entrypoint steps, which only talk to Postgres; avatars and imported
      ZIPs go straight to the database, never to disk. Added
      `read_only: true` plus a `tmpfs: [/tmp]` mount (cheap insurance, no
      known writer needs it) to the `app` service in `docker-compose.yml`.
      Verified on a real dev.rwnd.tv deploy — migrations, seed, and the
      API all started cleanly and `/api/v1/health` returned `ok`.
- [x] **Cut the first tagged release** (2026-08-26 added, GHCR cleanup folded in 2026-08-29, done 2026-08-29/30) — M3\
      `v1.0.0` tagged (`package.json` bumped across all four workspaces),
      triggering `release.yml`'s existing tag-push behavior — multi-arch
      build, `latest`/`1.0`/`1.0.0` tags alongside `edge`, cosign signing,
      and (added as part of this) an auto-created GitHub Release built
      from `git log <prev-tag>..<tag>`. GHCR cleanup added ahead of the
      tag (`dataaxiom/ghcr-cleanup-action`, dry-run verified first, then
      flipped live) so the untagged per-platform images every push had
      been leaving behind stop accumulating unbounded.\
      One piece missed at the time and caught by the M3 documentation
      pass right after: `docker-compose.yml` still pulled `:edge` even
      after `:latest` started pointing at the real release — fixed
      alongside that pass, see this file's Documentation section.

## History page

- [x] **Redesign the History page as a full-width grid of watch tiles, with filter/sort/multi-select** (2026-08-23 14:15 added, done 2026-08-26) — M3\
      History was M1's first pass: a narrow single-column list of plays
      with a per-row Remove button, never brought up to the full gallery
      treatment Shows/Movies got in M2. Broadened mid-implementation
      (2026-08-26) from a watch-only history into an **activity** page —
      the user's own actions across the app: watches, ratings, watchlist
      adds, and dropped shows, not just plays. Done: rebuilt as
      `HistoryPage.tsx`, a full-width `PosterGrid` of `ActivityTile`s
      reusing `LibraryControls`/`FiltersPanel`, the same shell Shows/
      Movies use. New `GET /activity` endpoint (new `activity.ts` route)
      unions plays/ratings/watchlist_items/droppedShows via
      a Drizzle CTE (`unionAll`), with server-side title filter, a kind
      filter, four sort orders (occurred asc/desc, title asc/desc), and
      offset/limit pagination (History can run to tens of thousands of
      rows, unlike Shows/Movies' ~500-item client-side galleries). New
      `DELETE /activity` bulk-remove deletes the underlying row for
      watch/rating/watchlist entries and un-drops (rather than deleting)
      a dropped entry, reusing the same effective-state CASE logic now
      extracted into `apps/api/src/lib/dropped.ts`. New `PATCH /plays/{id}`
      edits a watch's date and always flips `source` to `'manual'`. Day-
      of-week headings (including the 1900-01-01 "Unknown date" Trakt
      sentinel bucket) render only under a chronological sort; a title
      sort renders one flat grid. `WatchDateDialog.tsx` gained additive
      `initialWatchedAt`/`titleOverride`/`confirmLabel` props so the same
      dialog serves the single-selection "Edit date…" action here.
      Un-blocks part of the ratings/watchlist TODO items above — this
      page is now the first place either surfaces in the UI at all,
      though only read-only; setting/changing a rating or watchlist entry
      is still unbuilt.

## Ratings & watchlist

- [x] **Explore how ratings should work** (2026-08-23 14:15 added, done 2026-08-27) — M3\
      Trakt import already brings in per-show/movie ratings (1-10,
      the `ratings` table) and Clear database/Backup/Restore already
      treat them as a first-class category, but nothing in the UI
      surfaced or let you set one. Design pass settled: a 5-star, whole-
      stars-only widget (each star = 2 points on the stored 1-10 scale;
      an odd Trakt-imported value like 7 rounds to the nearest star for
      display — 4★ — but is never rewritten until re-rated), each star
      level showing a preset guide label + meaning to help pick
      (`rating.levels.*` in the locale files) rather than a personal
      note, fully independent of watched status (rating never touches
      `plays`), covering shows/movies/episodes in one pass, with the
      Activity feed staying read-only. No DB migration needed — the
      `ratings` table already had exactly this shape.\
      Built: `PUT`/`DELETE /library/{shows,movies}/{slug}/rating` and
      `.../seasons/{n}/episodes/{n}/rating` (the episode route resolves/
      creates the local episode row on demand via `resolveEpisode`,
      since an episode has none until first watched or now rated — see
      `apps/api/src/routes/library.ts`); `myRating` added to the show/
      movie/episode detail and both gallery-list responses. New shared
      `RatingPicker.tsx` (the star widget, `apps/web/src/lib/rating.ts`
      for the pure star-math) wired into `ShowDetailPage.tsx`/
      `MovieDetailPage.tsx`'s action row, `EpisodeCard.tsx` (a hover-
      revealed overlay control) and `EpisodeDetailPage.tsx`, the last two
      via a new `use-episode-rating-actions.ts` hook mirroring
      `use-episode-watch-actions.ts` rather than extending it. Gallery
      gained an independent "My rating" sort/filter
      (`MyRatingFilterPanel.tsx`) alongside the pre-existing TMDB-
      `voteAverage` one, with its own tri-state Unrated toggle — unlike
      TMDB's rating, most of a library starts out unrated, so hiding/
      isolating unrated titles is a real query here. Also stood up
      `apps/web`'s first vitest project (`apps/web/vitest.config.ts`,
      Node environment, no jsdom) so `library-filter.ts` and
      `rating.ts`'s pure functions — written to be testable since the
      file's own docstring predates this — finally have real test
      coverage.

- [x] **Explore how the watchlist should work** (2026-08-23 14:15 added, done 2026-08-27) — M3\
      Trakt import already brought in a flat per-user watchlist
      (`watchlist_items`) and Clear database/Backup/Restore/CSV export
      already treated it as a first-class category, but there was no UI
      at all — no page, no add/remove, no indicator. ROADMAP.md bundled
      "custom lists" into the same item; the design pass (talked through
      with James, 2026-08-27) settled that as the same feature, not a
      separate one: any number of named watchlists per user, not just
      one flat list.\
      **Settled design**: a **Default** list, auto-created at
      registration (`ensureDefaultWatchlist`,
      `apps/api/src/lib/watchlists.ts`), never renameable or deletable —
      what the one-click toggle on a show/movie page writes to (same
      one-click shape as Drop/Undrop and RatingPicker). Custom lists are
      freely created/renamed/deleted, managed through a secondary dialog
      rather than the one-click button — James: wanted single-click for
      the common case, happy for the rest to need more UI. A title can
      sit on several lists at once, or none. List names are unique
      **per user**, not globally (two users can each have "Cool Sci-fi
      Stuff!") — if sharing ever happens, disambiguate via the owner's
      username rather than constraining the data. A list's cover art
      defaults to its most recently added item's poster, with an option
      to pin a specific item instead (falls back automatically if the
      pinned item is later removed). Episode-level watchlist entries
      stay possible at the schema level (Trakt can produce one) but the
      UI only ever shows/creates movie and show entries — deliberately
      left open to enable later. Clearing the Watchlist category
      (Settings > Database) deletes custom lists too, leaving an emptied
      Default. A watchlisted show (even with zero watch history) now
      also feeds the Dashboard's Upcoming row, scanning forward from
      season 1 the same way an already-existing "no watched season yet"
      case already did — no new logic needed there. Movies deliberately
      stay out of Upcoming (no next-episode concept) — a future idea,
      not built.\
      **Data model**: new `watchlists` table
      (`packages/db/src/schema.ts`) — `userId`, `name`, `isDefault`, a
      nullable `coverItemId` (`ON DELETE SET NULL`, resolved at read
      time). `watchlist_items` gained `watchlistId`, and its unique
      index moved from `(userId, entityType, entityId)` to
      `(watchlistId, entityType, entityId)` — that's the whole
      multi-list-membership feature. Migration `0022` (hand-edited
      backfill: create `watchlists`, seed one Default per existing user,
      add `watchlist_id` nullable → backfill → `SET NOT NULL`, same
      shape as `0004`'s slug backfill) rehearsed for real against a
      seeded local Postgres before being trusted — confirmed exactly one
      Default per user, zero orphaned items, and a re-run of
      `db:generate` afterward produced no further drift.\
      **Backend**: new `apps/api/src/routes/watchlists.ts` (list/create/
      rename/delete a watchlist, plus the per-list gallery), and
      `PUT`/`DELETE /library/{shows,movies}/{slug}/watchlists/{id}` in
      `library.ts` for per-title membership (mirrors the rating routes'
      shape). `myWatchlistIds` added to the show/movie detail responses,
      same convention as `myRating`. Every existing watchlist writer —
      Trakt OAuth/ZIP import, CSV import/export, JSON backup build/
      restore, the activity feed — updated to target a real
      `watchlistId` instead of the old per-user uniqueness; JSON backup
      bumped to `BACKUP_FORMAT_VERSION` 3 (a `list` name per entry plus
      a roster of custom lists), with a `backups-v2.ts` frozen schema
      and `migrateV2BackupFile` up-converter following the exact
      precedent `backups-v1.ts`/the 1→2 migration already set — every
      pre-existing entry lands on Default, losslessly. CSV's
      `watchlist.csv` gained an optional `list` column (round-trips a
      custom list's name, get-or-created on import) without breaking an
      older export's import. The Activity feed's watchlist entries now
      name their list (`listName`) — required widening all four branches
      of its `unionAll` (Postgres needs them set-compatible), not just
      the watchlist one.\
      **Frontend**: new `/watchlists` (tile grid, poster = cover art +
      item count, "+ New list") and `/watchlists/{id}` (that list's
      gallery — title filter + sort only, deliberately lighter than
      Shows/Movies' full filter-panel stack) pages, a new sidebar entry
      between Movies and History. Show/movie pages gained a
      `WatchlistButton` (`components/library/WatchlistButton.tsx`) — one
      shared component rather than
      duplicated per page, backed by `use-watchlist-actions.ts` (mirrors
      the existing `use-episode-*-actions.ts` "one hook, two consumers"
      shape): the one-click Default toggle plus an icon-only button
      opening a checkbox dialog for custom lists, with an inline
      "+ New list" that creates and adds in one step.\
      **Verified**: a dedicated `apps/api/src/test/watchlists.test.ts`
      (11 tests — Default immutability, duplicate-name rejection,
      multi-list membership and idempotency, cross-user isolation, cover
      resolution including the pin/fallback behaviour, clear-data, and
      the Activity feed's `listName`) plus the existing suite, all 335
      tests run for real against a live local Postgres (WSL2, not just
      typechecked) — worth calling out since a past session's own retro
      noted this sandbox previously had no live Postgres to verify
      against at all. `pnpm lint`/`typecheck`/`format:check` all clean.

- [x] **`/watchlists/{id}` puts a raw UUID in the URL** (2026-09-03 13:44
      added, done 2026-09-04)\
      James, 2026-09-03, on being shown this route as precedent while
      designing `/admin/users/{id}`'s URL: "I would regard that as a
      defect and not a pattern to be replicated." Fixed with the cheap
      option he confirmed: the exact cosmetic-slug pattern
      `/admin/users/{id}/{slug}` shipped the day before (see "Split the
      admin Users list..." above), applied verbatim to
      `/watchlists/{id}/{slug}`. Frontend only — no migration, no new
      column, no API change: `GET /watchlists/{id}` still validates its id
      as `uuidSchema` and never sees the slug, since `api-client.ts`'s
      `watchlists.get`/`update`/`delete` all take the id alone.\
      `WatchlistsPage.tsx` builds the segment with
      `slugify(watchlist.name)` (`packages/shared/src/slug.ts`, the same
      helper `UserRow.tsx` uses), falling back to the slugless URL when a
      name slugifies to nothing; `App.tsx` registers `/watchlists/:id/:slug`
      as a second route onto the same component, carrying
      `handle: fullWidthHandle` like its sibling (without it the page
      would silently drop from full-viewport width to the 896px reading
      column on any slugged URL, since `Layout.tsx` sizes itself off
      `useMatches()`); and `WatchlistDetailPage.tsx` still resolves by
      `{id}` alone, with nothing canonicalizing or redirecting, so a stale
      slug after a rename (including one made from the watchlist's own
      page) keeps working, same as James confirmed for the admin
      precedent. `PageTitleEffect.tsx` got the same
      dual-match-then-merge treatment its `/admin/users` breadcrumb
      already had, since it re-matches routes itself and doesn't pick up
      a new sibling route automatically.\
      The more ambitious version this item also sketched, a real stored
      `/watchlists/{slug}` with its own column and collision suffixing,
      was deliberately not taken: unique-per-user names still don't imply
      unique slugs ("Sci-Fi!" and "Sci Fi" both give `sci-fi`), a name can
      be emoji or punctuation only, and it would have forced a rename
      policy (repoint and break old links, or freeze the original the way
      `generateUniqueShowSlug` does) for a URL only its owner ever sees.\
      The "worth grepping for other raw-UUID routes" note was checked:
      `/watchlists/:id` and `/admin/users/:id` were the only two in
      `App.tsx`, so this closes the class rather than one instance.\
      **Verified**: new `apps/web/src/routes/WatchlistsPage.test.tsx`
      covers both link-construction branches, including the empty-slug
      fallback, the one branch the admin version's own test never
      exercised. `pnpm lint`/`format:check`/`typecheck` clean, full
      `apps/web` test suite (109 tests) run.

- [x] **Don't allow rating anything that hasn't aired/released yet** (2026-09-06 added, done 2026-09-17)

      The 5-star `RatingPicker` used to render and work regardless of
      air/release date. Now hidden entirely (per James: not disabled with
      an explanation, despite that being the usual house style for a
      blocked control - a star picker for something that can't be rated at
      all has no plausible next click) for an unaired episode
      (`EpisodeDetailPage.tsx`, `EpisodeCard.tsx`, reusing
      `useEpisodeWatchActions`' existing `notAiredYet`), an unreleased
      movie (`MovieDetailPage.tsx`, new `notReleasedYet`), and a show with
      zero aired episodes (`ShowDetailPage.tsx`; James: block on
      `airedEpisodes === 0` specifically, treating `null` - not yet cached
      by the metadata refresher - as *not* blocked, so an uncached show
      doesn't lose its rating control).

      Enforced server-side too, all three PUT routes in
      `apps/api/src/routes/library/ratings.ts`: the episode route widens
      `resolveEpisode`'s narrowed local type to check the `firstAired` it
      already fetches; the movie route computes the region-resolved
      release date the same way the movie detail page displays it
      (`resolveReleaseDate`/`localeRegion`); the show route adds the same
      `airedEpisodeCount` aggregate query the detail route already builds.
      All three 400 with a plain-sentence error on failure.

      `use-episode-rating-actions.ts`'s old comment ("no aired-date
      guard... rating is independent of watched status") was about
      decoupling from the watched toggle specifically, not a decision that
      unaired content should be ratable - reworded rather than reversed.

      This work directly led to a follow-up request to apply the same
      "hidden, not disabled" treatment to the show/season/episode/movie
      *watched* controls too (block marking anything watched before it
      airs/releases) - see the Sensible defaults section below, done the
      same day. Live testing of that follow-up also surfaced a related,
      separate bug in the show page's own fully-watched detection, logged
      in TODO.md rather than fixed here.

- [x] **Sort and filter the Watchlist detail page by release year and TMDB rating** (2026-09-21 added, narrowed 2026-09-21, rating sort added 2026-09-21, status split off, done 2026-09-22; M6)

      The status-filter third of the original ask stays open, split off
      into its own TODO.md item (a genuine design decision about mixed
      show/movie status vocabularies, not scoped into M6 to begin with).

      `voteAverage` added to `watchlistItemMediaSchema`
      (packages/shared) and to both item queries in the `GET /watchlists/
      {id}` route (`apps/api/src/routes/watchlists.ts`) - community
      rating, not the user's own `myRating`, since a watchlisted title is
      by definition usually unwatched so `myRating` would be null for
      nearly every row. `WatchlistDetailPage.tsx`'s `SortKey` union and
      `sortItems` switch gained `yearDesc`/`yearAsc`/`ratingDesc`/
      `ratingAsc`, reusing the library gallery pages' own generic
      `yearComparator*`/`ratingComparator*`/`filterByReleaseYear`/
      `filterByRating`/`yearRange`/`ratingRange` helpers
      (`lib/library-filter.ts`) rather than writing new ones. A "Filters…"
      button plus `ReleaseYearFilterPanel`/`RatingFilterPanel` (same
      components ShowsPage.tsx uses) now sit between the title filter and
      sort dropdown, only rendered when at least one item on the list has
      a known year or rating - same "nothing to build a slider from"
      guard the gallery pages use. Not cookie-persisted, matching this
      page's existing filter-state convention (a watchlist holds a
      handful of titles; the page's own doc comment already explains why
      it stays lighter than the galleries).

      New `WatchlistDetailPage.test.tsx` (no test file existed for this
      page before) covering both new sort dimensions, both new filter
      dimensions (driven via `fireEvent.change` on the underlying native
      range inputs — `userEvent` has no built-in drag simulation for
      `<input type="range">`), the Filters button's conditional
      visibility, and the Reset button. API test extension in
      `watchlists.test.ts` confirming `voteAverage` comes through
      correctly for both a show and a movie item, and stays `null` for
      one with no cached rating yet.

## Security

- [x] **Full security review before M3 closes** (2026-08-26 added, done 2026-08-29) — M3\
      James, 2026-08-26: wanted a full review as part of "ready for real
      use," not just `SECURITY.md`'s existing reporting policy. Ran as a
      structured OWASP ASVS 4.0.3 Level 1 pass — see
      `docs/security/asvs-l1.md` for the full requirement-by-requirement
      record and `docs/adr/0007-security-posture.md` for the trust model
      and every accepted-risk decision — delivered as ten staged,
      individually-verified commits (Stages A–J), each gated on the full
      test suite (grew from 411 to 485 tests over the review) plus
      lint/typecheck/format/knip, several also verified against a live
      dev.rwnd.tv or rwnd.tv deploy rather than code review alone.\
      **A** — characterization tests for session/account-token behaviour
      that had none, plus the ASVS record scaffold.\
      **B** — the real structural fix: replaced auth being opt-in per
      route (`middleware: [requireAuth]`, 100 call sites across 17
      files — forgetting the line silently published a route) with a
      single fail-closed `requireSession` gate and an explicit
      `PUBLIC_ROUTES` allow-list, plus a `route-coverage.test.ts` that
      walks the generated OpenAPI document and fails CI if a future route
      is added without an auth decision. Also closed `/api/docs` and the
      OpenAPI document, previously unauthenticated.\
      **C** — CSRF (`hono/csrf`) and body-size limits (`hono/body-limit`)
      on the 6 hand-written multipart routes and a 1MB JSON default
      everywhere else; the Plex webhook deliberately exempted from CSRF
      (bearer-token authenticated, not cookie-based, and Plex itself
      sends none of the fetch-metadata headers CSRF checks).\
      **D** — `hono/secure-headers`: a strict CSP (`script-src`/
      `style-src 'self'`, no `unsafe-inline` — the Vite build emits no
      inline scripts/styles), X-Frame-Options, nosniff, Permissions-
      Policy, and HSTS gated on `COOKIE_SECURE`. Verified against a real
      dev.rwnd.tv deploy: zero console errors, posters/avatar rendering
      normally under the enforcing policy.\
      **E** — anti-automation: an in-memory per-IP rate limiter (login,
      register/setup, forgot-password — both per-IP and per-target-
      email, the Plex webhook per-token) plus a new DB-backed
      `login_attempts` table (migration 0024) for per-account exponential
      backoff after 5 failed logins, returning the identical generic
      error a wrong password gets so the lockout itself can't become a
      new enumeration oracle. Also gave `pending_webhook_events` a
      90-day retention sweep, closing a "no retention policy" gap its own
      schema comment used to document as accepted.\
      **F** — avatar uploads now sniff real file-signature bytes rather
      than trusting the client-declared type (new `lib/image-sniff.ts`);
      a login-timing fix (`verifyDummyPassword`) so an unknown email
      doesn't resolve measurably faster than a wrong password; TMDB/TVDB
      `externalId` constrained to 12 numeric digits across all three
      request shapes; the invite-redemption race closed by making the
      claim itself atomic inside a transaction (verified with a real
      `Promise.all` concurrency test, which caught a genuine ordering bug
      — the FK from `invites.usedBy` to `users.id` — during development,
      not just a sequential-replay test). Register's enumeration surface
      was deliberately _not_ replaced with a generic response after
      discussing the tradeoff — GitHub keeps a distinct 409 too, Google's
      Identity Platform has moved the other way; kept the 409 but added a
      notification email to the _existing_ account when someone tries to
      register with its address, rate-limited to one per day so
      registration itself can't become an inbox-bombing vector.\
      **G** — the TMDB API key (query-string auth, unlike TVDB's Bearer
      header) is now redacted before a network-level fetch failure could
      ever let it reach a log line; the two remaining `console.error`
      calls that logged a user's email now log the user id instead;
      minimal `[security]`-prefixed event logging on login and admin
      settings changes.\
      **H** — CodeQL (`javascript-typescript`, weekly cron), `pnpm audit`
      (blocking at high/critical, informational below that — verified
      locally first, both the current clean pass and the two known dev-
      only esbuild advisories it correctly doesn't gate on), a
      `dependency-review` job on PRs, Trivy image scanning in both CI and
      release, SBOM + provenance attestation on published images, and
      every workflow `uses:` pinned to a commit SHA (resolved via `gh
api`, not guessed).\
      **I** — the actual highest-impact finding of the review:
      `docker-compose.yml`'s `COOKIE_SECURE: ${COOKIE_SECURE:-false}`
      silently overrode `env.ts`'s own NODE_ENV-based production default
      on every real deployment. Fixed at two layers after verifying each
      against real isolated Docker deploys on the home-server, not just
      reasoning about it: switched `environment:` to bare `- VAR`
      list-style (confirmed via `docker compose run … env` that this
      genuinely omits an unset variable, unlike compose's misleading
      "defaulting to a blank string" warning text), _and_ made `env.ts`
      treat an empty string the same as unset — because a self-hoster's
      real `.env` file (copied from `.env.example`, which ships
      `COOKIE_SECURE=` with nothing after the `=`) defines an empty
      string, not an absent variable, which the first fix alone didn't
      catch. The same empty-string testing surfaced a genuine pre-
      existing bug unrelated to this review's own changes: `APP_URL`'s
      eager `.url()` check crashed any self-hosted instance that didn't
      configure SMTP. Also made `TRUST_PROXY`/`BIND_ADDRESS` actually
      configurable, hardened both containers (`no-new-privileges` on
      both; `cap_drop: [ALL]` on the app only — confirmed by testing that
      it breaks Postgres's own entrypoint before deciding against it on
      `db`), an explicit Postgres pool `max`, and a new "Securing your
      instance" section in `docs/self-hosting.md`.\
      **J** — this record: `docs/adr/0007-security-posture.md`, the ASVS
      record finalized with no `Pending` rows left, `SECURITY.md`'s stale
      `lib/tokens.ts` path fixed, and deferred items logged below.\
      **Left open**: `http://rwnd.tv/` still serves the app with no
      HTTPS redirect — a home-server reverse-proxy config change, not
      something in this repository. Needs James directly, or explicit
      go-ahead to do it over SSH.
- [x] **Smaller security-review follow-ups** (2026-08-29 added, done 2026-08-29)\
      Four unrelated fixes from the 2026-08-29 ASVS pass
      (`docs/security/asvs-l1.md`), bundled per the item's own grouping:
      (1) `Cache-Control: no-store` now sent on every `/api/*` response by
      default (`apps/api/src/app.ts`), set before route handlers run so
      the avatar route's own long-lived `private, max-age=31536000,
immutable` still overrides it (V8.2.1); (2) `packages/db`'s
      `migrate.ts`/`seed.ts`/`reset-dev.ts`/`drizzle.config.ts` now share
      one validated `loadDbEnv()` (new `packages/db/src/env.ts`, exported
      from the package) instead of four independent
      `process.env.DATABASE_URL` reads that had already drifted; added an
      explicit, opt-in `DATABASE_SSL` var threaded through
      `createDatabase()`'s `postgres()` call (default off — the bundled
      `db` service shares a docker-compose network with `app`, an
      unencrypted link both already trust implicitly) and through
      `apps/api`'s own `env.ts`/`docker-compose.yml`; (3) reassessed the
      password-reset/email-change tokens' 1h TTL against ASVS V2.7.2's
      10-minute out-of-band guidance and kept it — that guidance targets a
      true out-of-band channel (SMS, push), not an emailed link the user
      may not open immediately, recorded as a comment in
      `lib/account-tokens.ts`; (4) structured logging: left as-is
      deliberately, not silently — a general request-logging pipeline
      stays out of scope, narrower than the item's own framing suggested
      it might land, so `docs/security/asvs-l1.md`'s deferred-items list
      keeps that one open rather than marking it closed. Also fixed two
      stale bullets in that same list left over from "Further container
      hardening" (image signing, `read_only: true`) that were closed in an
      earlier same-day pass but never checked off there.\
      **Verified**: new tests (`hardening.test.ts`'s Cache-Control block,
      `packages/db/src/env.test.ts`, `apps/api/src/env.test.ts`'s
      `DATABASE_SSL` block) plus the full existing suite, against a
      migrated local Postgres; lint/typecheck/format clean; deployed to
      dev.rwnd.tv and confirmed a live response carries `no-store` while
      the avatar image doesn't.
- [x] **Adopt the `__Host-` cookie prefix** (2026-08-29 added, done 2026-08-29)\
      ASVS V3.4.4. `apps/api/src/lib/cookies.ts` gained a `sessionCookieName()`
      that applies the `__Host-` prefix whenever `env.COOKIE_SECURE` is true,
      and leaves the cookie name as-is otherwise — the prefix mandates
      `Secure`, which a browser enforces by dropping the cookie outright on
      a plain-HTTP LAN-only deployment (a legitimate, documented
      configuration — `docs/self-hosting.md`), so it can't be applied
      unconditionally. Every read and write site now goes through this one
      function rather than `env.SESSION_COOKIE_NAME` directly — the two
      direct `getCookie(c, env.SESSION_COOKIE_NAME)` call sites in
      `routes/auth.ts` (logout, and reading the current session's token
      during a password change) and `middleware/auth.ts`'s own read, all
      replaced with a shared `getSessionToken()` — so the read and write
      sides can't drift onto different names. Documented in
      `docs/self-hosting.md`'s "Securing your instance" section: flipping
      `COOKIE_SECURE` on renames the cookie, so everyone (including the
      admin) gets logged out once as part of that change — expected, not a
      regression.\
      **Verified**: a new `apps/api/src/lib/cookies.test.ts` unit-tests
      `sessionCookieName()` directly against both branches (env.ts's
      `loadEnv()` caches per-process, so a real request can't flip
      `COOKIE_SECURE` mid-suite to exercise both); the full `session.test.ts`
      and `auth.test.ts` suites still pass unchanged against a migrated
      local Postgres; lint/typecheck/format clean; deployed to dev.rwnd.tv
      (which runs with `COOKIE_SECURE=true`, confirmed via its `Strict-
Transport-Security` header) and confirmed the app stays healthy and
      an unauthenticated request to a protected route still 401s.
- [x] **Session management: list and revoke active sessions** (2026-08-29 added, done 2026-08-29)\
      ASVS V3.3.2/F-24. `sessions` gained a `lastUsedAt` column (migration
      0025); `resolveSession()` (`apps/api/src/lib/session.ts`) bumps it on
      use, throttled to once a minute so an ordinary browsing session
      doesn't turn every request into a write. Went further than the TODO's
      own framing while the throttle infrastructure was already there: this
      also slides the session's `expiresAt` forward on the same throttled
      touch (both the DB row and the cookie's own `Expires`, re-sent by
      `middleware/auth.ts`'s `requireSession` whenever `resolveSession()`
      reports a renewal) — a session now expires 30 days after its _last_
      use, not 30 days after login, fully closing V3.3.2 rather than the
      list/revoke half alone. New `GET`/`DELETE /auth/me/sessions` routes
      (`listSessions`/`revokeSessionById`/`findSessionId` in `session.ts`)
      back a new `SessionsCard.tsx` in the web account page, sitting right
      after Change Password — revoking is scoped by `userId` so one user can
      never touch another's session, and the API itself allows revoking the
      current session too (no special-casing), though the UI only offers
      Revoke on the _other_ rows since LogoutButton already covers ending
      the current one with clearer wording.\
      **Verified**: new tests in `session.test.ts` (list/revoke, cross-user
      isolation, 404s, the lastUsedAt throttle, and the sliding-expiry
      renewal including that the cookie itself gets re-sent) plus the full
      existing suite, against a migrated local Postgres; lint/typecheck/
      format clean. Live on dev.rwnd.tv: registered a throwaway
      `@mailinator.com` account, confirmed the session list renders with
      the live User-Agent/IP/timestamps, created a second session via
      `curl` and revoked it from the UI (list refreshed automatically), and
      deleted the throwaway account afterward. That live check caught a
      real bug in the _previous_ commit — see "Fix a 500 on every
      cookie-clearing route once COOKIE_SECURE is true" — which a UI-only
      review would have missed entirely.
- [x] **Invite-creation route** (2026-08-29 added, done 2026-08-29)\
      F-22. New `POST`/`GET`/`DELETE /invites` (admin-only,
      `apps/api/src/routes/invites.ts`) — a plaintext code shown exactly
      once on creation (only `codeHash` is ever stored, same shape as a
      session/API token), 7-day expiry, `status` (`pending`/`used`/
      `expired`) computed from `usedBy`/`expiresAt` rather than a separate
      column. Instance-wide rather than scoped to the creating admin, so a
      multi-admin instance doesn't risk two admins handing out duplicate
      invites. New `InvitesPanel.tsx` in the web Settings page, self-gated
      on `registrationMode === 'invite'` (hides the whole card otherwise,
      unlike DatabasePanel's partial self-gating on `backupsConfigured`)
      — reuses `TokensPanel.tsx`'s "show once, copy to clipboard" pattern
      for the freshly-created code.\
      **Verified**: a new `invites.test.ts` (10 tests — admin/non-admin/
      unauthenticated for all three routes, status computation, and an
      end-to-end check that a created code actually redeems at
      `POST /auth/register`) plus `route-coverage.test.ts`, against a
      migrated local Postgres; lint/typecheck/format/knip clean. Live on
      dev.rwnd.tv: confirmed both routes 401 unauthenticated and 403 for
      an authenticated non-admin (registered a throwaway account for this,
      deleted afterward) — no admin credentials for dev.rwnd.tv to also
      click through the panel itself live, so that half relies on the test
      suite and code review rather than a live UI walkthrough.
- [x] **Notify on password/email change** (2026-08-29 added, done 2026-08-30)\
      ASVS V2.5.5. `sendPasswordChangedNotice`/`sendEmailChangedNotice`
      added to `lib/email.ts`, sent (best-effort, same pattern as every
      other send in that file) from `POST /auth/me/password` and
      `POST /auth/confirm-email-change`. The email-changed notice
      deliberately goes to the _old_ address — fetched from the `users`
      row before the update overwrites it — not the new one, which already
      proved ownership via the confirmation link itself. Both guarded on
      `isEmailConfigured()` explicitly, since (unlike registration) neither
      route otherwise requires email to be configured at all.\
      **Verified** with real delivery, not just a passing test: two
      throwaway `@mailinator.com` addresses on dev.rwnd.tv (which has real
      SMTP configured) — registered account A, changed its password,
      confirmed "Your rwnd.tv password was changed" actually arrived in
      A's inbox; requested a change to address B, confirmed via the token
      in B's actual received email (not a DB-inspected token), then
      confirmed "Your rwnd.tv email address was changed" arrived in A's
      (the _old_ address's) inbox naming B by name. Also the existing
      `account-tokens.test.ts`/`session.test.ts` suites (unchanged, still
      passing — both routes still succeed even when the notice send itself
      fails, e.g. no SMTP listening in the test env) against a migrated
      local Postgres; lint/typecheck/format/knip clean. Both throwaway
      accounts deleted after.
- [x] **Breached-password check on registration/password change** (2026-08-29 added, done 2026-08-30)\
      ASVS V2.1.7. New `isPasswordPwned()` (`apps/api/src/lib/hibp.ts`) —
      HIBP's k-anonymity range API, only a 5-char SHA-1 prefix ever leaves
      the instance. Fails open (network error, timeout, or non-200 all
      allow the password) so an offline self-hosted instance can still set
      one — documented in `docs/self-hosting.md`. Wired into all four
      places a password gets set: `/setup`, `/auth/register`,
      `POST /auth/me/password`, and `POST /auth/reset-password` — the
      reset-password check runs _before_ redeeming the single-use token,
      deliberately, so a rejected weak password doesn't force a whole new
      "forgot password" round trip.\
      Also added `apps/api/src/test/fetch-defaults.ts` (a new Vitest
      `setupFiles` entry) — without it, this check would have made nearly
      every test in the suite hit the real network on every user-creation-
      shaped test, since `/setup`/`/auth/register` run throughout via
      helper functions. Checked the suite's actual fixture passwords
      (`correct-horse-battery-staple` and its variants) against the real
      HIBP API by hand before relying on this — all currently clean — but
      a global stub means the suite doesn't quietly depend on that staying
      true forever.\
      **Verified**: new tests — `hibp.test.ts` (6, unit-level: match/no-
      match, fails open on network error/timeout/non-200, confirms only
      the 5-char prefix ever gets sent) plus one rejection test at each of
      the four call sites, including one confirming the reset token
      survives a rejected password — against a migrated local Postgres;
      full existing suite unchanged and passing; lint/typecheck/format/
      knip clean. Live on dev.rwnd.tv against the real HIBP API (not
      mocked): a registration attempt with a genuinely breached password
      (`password123456`) was rejected with the same 400, then a strong
      random password succeeded normally — throwaway account deleted
      after.
- [x] **Admin MFA** (2026-08-29 added, done 2026-08-30)\
      ASVS V4.3.1. Opt-in for any user, not admin-only — the finding was
      about admin accounts specifically, but there's no reason to gate the
      option itself by role when the same code path benefits anyone on a
      shared instance. TOTP hand-rolled on `node:crypto`
      (`apps/api/src/lib/totp.ts` — HMAC-SHA1, base32, dynamic truncation,
      a ±1-step window) rather than a library, verified against RFC 6238
      Appendix B's own published test vectors, including reject cases
      (wrong code, a step outside the window) so a too-permissive bug
      couldn't pass silently. Two new tables: `user_totp` (one row per
      user, `confirmedAt` gating whether it actually applies to login yet
      — a mis-scanned QR code during enrollment can't lock anyone out of
      an account that was never really protected) and
      `user_recovery_codes` (10 single-use codes, generated once at
      confirmation) — deliberately _not_ a third `user_credentials` type,
      since TOTP is a second factor on top of a local credential rather
      than an alternative primary one; see the ADR 0003 update. Secrets
      encrypted at rest with the same AES-256-GCM path as Trakt tokens
      (`lib/crypto.ts`), which makes `ENCRYPTION_KEY` load-bearing for
      MFA too — `env.ts`'s shape validation now runs whenever it's set,
      not just when `TRAKT_CLIENT_ID` requires it, and a new
      `mfaAvailable` field in `GET /settings` lets the web app hide the
      whole feature when it's unset rather than let someone enroll into
      something that'll fail on confirmation.\
      Login flow: a confirmed-TOTP account's `POST /auth/login` no longer
      creates a session — it creates a short-lived (5 min) single-use
      `mfa_challenges` row instead, exchanged at a new
      `POST /auth/login/mfa` for the real session. A wrong code
      deliberately does _not_ consume the challenge (a typo is the
      overwhelmingly common case) — only the route's own rate limit and
      the challenge's own expiry bound how many guesses are possible; only
      a _correct_ code consumes it. Recovery codes work at every "prove
      it's still you" point (disabling MFA, regenerating codes, the login
      challenge itself) as a TOTP-code alternative, for someone who's lost
      their authenticator app.\
      New `apps/api/src/routes/mfa.ts` (enroll/confirm/disable/
      regenerate-recovery-codes) and a `MfaCard.tsx` in the web Account
      page — QR code via `react-qr-code` (picked over `qrcode`, which
      bundles a CLI and `yargs` neither this app nor the browser needs;
      `react-qr-code`'s only two dependencies are `qrcode-generator` and
      `prop-types`) plus the base32 secret shown as a fallback for manual
      entry. `LoginPage.tsx` gained a second step for the code/recovery-
      code exchange rather than a separate route, since both steps are one
      continuous "logging in" moment for the person doing it.\
      **Verified**: RFC 6238 vector tests (`totp.test.ts`, all 6 of the
      RFC's own published SHA1 vectors) plus `recovery-codes.test.ts` and
      23 route-level tests (`mfa.test.ts` — enrollment, both disable
      paths, regeneration, cross-user isolation, and the full login-
      challenge flow including that a wrong code doesn't burn the
      challenge and a recovery code is genuinely single-use) against a
      migrated local Postgres; full existing suite (518 tests) unchanged
      and passing; lint/typecheck/format/knip clean. Live on dev.rwnd.tv:
      confirmed `mfaAvailable: true` is correctly computed, then a full
      register → enroll → confirm → login-challenge → TOTP-code login →
      recovery-code login → disable → delete-account round trip against
      the real API for a throwaway account, computing each TOTP code
      independently in a plain Node script using the same RFC 6238
      arithmetic as the production code (not read out of a debugger) —
      deliberately API-only rather than through the browser, since the
      browser available for this session was already logged into James's
      real dev.rwnd.tv account and switching it to a throwaway session
      risked disturbing that; the QR code's actual on-screen rendering
      wasn't visually confirmed as a result, though the `otpauthUri` string
      it's built from was confirmed correctly formed via the live API
      response.
- [x] **Force HTTPS + HSTS on the rwnd.tv reverse proxy** (2026-08-29 added, done 2026-08-30)\
      ASVS V9.1.1/V14.4.5 — the one finding the 2026-08-29 security review
      itself couldn't close, since it's a home-server reverse-proxy config
      change rather than anything in this repository. Investigated first
      rather than hand-editing anything: Nginx Proxy Manager stores its
      config in a SQLite database and regenerates nginx's actual config
      through its own app logic (API/web UI actions), so a direct database
      edit wouldn't reliably take effect and risks corrupting a file its
      own running process has open. A read-only query of that database
      (`SELECT ... FROM proxy_host`) pinned the finding down precisely:
      every other domain on the server (`bulman.io`, `plex.bulman.io`, 25+
      others) already had `ssl_forced`/`http2_support`/`hsts_enabled`/
      `hsts_subdomains` all set — `rwnd.tv` and `dev.rwnd.tv` were the only
      two at all-zero, and both already had a certificate provisioned
      (no new cert needed, just the toggles). James enabled Force SSL,
      HTTP/2 Support, HSTS Enabled, and HSTS Sub-domains on both proxy
      hosts in the NPM web UI.\
      **Verified**: `http://rwnd.tv/` and `http://dev.rwnd.tv/` now both
      301-redirect to HTTPS; both now send `Strict-Transport-Security`
      twice in the same response — the app's own header from Stage D
      (`max-age=15552000`) plus NPM's own (`max-age=63072000;
includeSubDomains; preload`) now that its HSTS setting is on too.
      Redundant but harmless — both agree on "always HTTPS," and this is
      the last item from the 2026-08-29 security review's Security
      section, which is now fully closed.

- [x] **`WebhookCard.tsx`'s source-picker failed silently on a losing concurrent request** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      The `setSource` mutation had no `onError` handler, and the app had
      no global toast/error mechanism to catch it either. The
      source-picker only disabled the specific button just clicked
      (`isPending && variables === option`), so sibling source buttons
      stayed clickable while a request was in flight, meaning a user who
      clicked two different source options in quick succession could fire
      two concurrent `PATCH /tokens/{id}` requests with the loser's 409
      going nowhere. Fixed in commit `c856b19` ("Fix WebhookCard's silent
      failure on a raced or stale source pick"): `setSource` now has an
      `onError` handler that surfaces a `sourceError` message, and all
      source buttons disable together (`disabled={setSource.isPending}`)
      while any request is pending.

- [x] **Extract the webhook self-link/redeem routes' shared claim logic into one helper, and unify `lockUserSource`/`lockEntity`'s duplicated advisory-lock primitive** (2026-09-21 added, M5 review, fixed 2026-09-22)\
      `apps/api/src/routes/tokens.ts`'s `claimLink` and
      `apps/api/src/routes/webhook-links.ts`'s redeem handler duplicated
      the same transaction/check/error-mapping shape (lock, check
      `hasLinkedSource`, check `hasConflictingServerLink`, write) with
      separate, differently-named error classes for the same three
      outcomes - the direct root cause of a real bug already fixed
      2026-09-21 (see the M4 milestone-wide review entry above): the
      `lockUserSource` advisory-lock fix had landed in `tokens.ts` only and
      was never backported to `webhook-links.ts`, because the invariant
      logic lived in two independent copies. Separately,
      `lib/webhook-accounts.ts`'s `lockUserSource` re-implemented the same
      `pg_advisory_xact_lock(hashtext($1), hashtext($2))` two-key locking
      shape already used by `lib/plays.ts`'s private `lockEntity`.\
      Fixed in commit `9fde200` ("Dedupe webhook claim-locking logic
      behind a shared advisory-lock primitive"): a new `lib/locks.ts`
      exports `lockUserScope` as the single shared advisory-lock primitive
      (`plays.ts`'s `lockEntity` now delegates to it), and
      `lib/webhook-accounts.ts` now exports `claimLinkForUser`/
      `claimLinkForUserOrThrow`, used by both `tokens.ts` and
      `webhook-links.ts`, with one `ClaimFailureReason` union and one
      shared response copy in place of the two previously differently-worded
      error classes. The now-dead standalone `lockUserSource` was removed
      in the immediately-following commit `151e153` ("Remove dead
      lockUserSource, un-export hasConflictingServerLink").

- [x] **Full structured request logging** (2026-08-29 added, re-homed here 2026-09-14, fixed 2026-09-16)\
      The M3 ASVS review (`docs/adr/0007-security-posture.md`,
      `docs/security/asvs-l1.md`) only ever added minimal
      `[security]`-prefixed event logging (`apps/api/src/lib/security-log.ts`),
      not a general request-logging pipeline. Left as a genuine,
      deliberately unclosed gap at the time, but the old Security section
      this item lived in got fully closed out and archived without this
      one item being carried forward, leaving `asvs-l1.md`'s "Deferred
      items" section pointing at a section that no longer existed.
      Re-homed to `docs/TODO.md` 2026-09-14 while scoping the M4
      milestone review, so the pointer resolved again.\
      Fixed 2026-09-16: a new `apps/api/src/middleware/request-log.ts`
      logs one structured line per request (method, redacted path,
      status, duration, user id, ip), hand-rolled rather than
      `hono/logger` (no hook to redact the path before it's formatted).
      A new `lib/redact-path.ts` scrubs webhook/calendar-feed tokens out
      of the path before anything is logged, since those live as URL
      path segments, not headers; see [ADR 0007](adr/0007-security-posture.md)'s
      2026-09-16 update for why that's the load-bearing design
      constraint. `LOG_FORMAT` env var (`json`/`pretty`/`silent`)
      controls output shape. `docs/security/asvs-l1.md` gained
      V7.1.2-V7.1.4 and V7.2.1-V7.2.2 rows for this. `lib/security-log.ts`
      stays a deliberately separate stream; see its own updated doc
      comment.

- [x] **M4 milestone code + security review** (2026-09-14 21:02 added, all 7 stages + milestone-wide pass completed 2026-09-15)\
      Per `CLAUDE.md`'s "Closing out a milestone" rule: before marking M4
      done in `ROADMAP.md`, ran both a code review and a security review
      over everything that shipped for it (122 commits since `v1.0.0`,
      M3's close), not just the latest diff. Matched M3's own method
      (`docs/adr/0007-security-posture.md`, a structured ASVS 4.0.3
      Level 1 pass) rather than a single `/security-review` run, since
      that skill has no scope argument and excludes several categories
      this milestone needed (dependency findings, secrets-at-rest
      nuance, hardening/audit-log gaps). Spanned multiple sessions; full
      plan at `C:\Users\James\.claude\plans\joyful-discovering-peach.md`.\
      **Stage 1** (webhook ingestion core & trust model): fixed a real
      TOCTOU race in `resolveWebhookAccount` (concurrent first-sighting
      deliveries for the same account could 500 on a unique-index
      collision; `apps/api/src/lib/webhook-accounts.ts`), with a
      regression test. Logged the TMDB/TVDB path-encoding item below as
      a follow-up. Everything else (rate limiting, log hygiene,
      token-in-URL auth, consent/attribution flow) checked against ADR
      0007 and found already covered or out of `/security-review`'s own
      scope. ASVS: V4.2.1 pass, new V11 section (business-logic/
      workflow-bypass) - pass, no bypass found.\
      **Stage 2** (admin & owner-role privilege model): no findings.
      Verified `assertNotLastAdmin`'s row-lock genuinely closes the
      concurrent-demotion race, bulk actions re-enforce every invariant
      server-side per item, `transfer-ownership` re-proves the password
      and locks the owner row before swapping, `GET /admin/users`
      exposes nothing beyond ADR 0007's already-accepted scope, and the
      password-reset trigger never lets an admin see/set another user's
      password. ASVS: V4.1.1, V4.1.2, V4.1.3, V4.2.1, V2.5.x, all pass.\
      **Stage 3** (scheduled database backups, verified against ADR
      0008): 6 of 7 ADR 0008 claims held exactly; one had drifted - the
      stale-`.partial` cleanup matched any `*.partial` file, not just
      this job's own `rwnd-<ISO>.sql.gz.partial` shape, so a
      human-placed `.partial` file sitting in the bind mount for 6h+
      would get silently deleted, contradicting the ADR's own "can't
      delete anything it didn't write" claim. Fixed with a matching
      regex, regression test added. Also found and logged a new
      cross-process concurrent-run risk (fixed separately, see above).
      Verified container hardening directly against docker-compose.yml.
      ASVS: V8.3.x, V12.1.1, V14.4.x, pass (V12.1.1 only after the fix).\
      **Stage 4** (calendar feeds & in-app calendar): found and fixed a
      real spoiler-protection gap - the .ics feed's SUMMARY field always
      embedded the real episode title regardless of
      `spoilerProtectionEnabled`, the one field an .ics subscriber can't
      avoid seeing. Fixed by reusing `episodeSummary()`'s existing
      null-title branch; regression test added. Verified the
      token-in-URL rate limit, `Cache-Control: no-store`, no token
      logging anywhere, and the `ENCRYPTION_KEY` 503 gate are all
      genuine, not just documented. ASVS: V2/V3 (token pattern), V9.1.x
      (no-store), pass; V8.2.x/V8.3.x and new V11 (spoiler invariant
      across every surface), pass after the fix.\
      **Stage 5** (Webhooks panel redesign & token-encryption posture
      change): found and fixed two real gaps. First, `serializeToken`
      called `decryptSecret` bare, so a single row encrypted under a
      since-rotated `ENCRYPTION_KEY` would 500 the whole `GET /tokens`
      list instead of falling back to `token: null`; wrapped in
      try/catch, regression test added (the same gap in
      `serializeCalendarFeed` logged separately, see below). Second,
      `PATCH /tokens/{id}` had no `source IS NULL` guard, so a token
      owner could silently overwrite `source` repeatedly via a direct
      API call, contradicting its documented "only settable once"
      contract; added the missing guard plus a 409 response and
      regression test. Verified AES-256-GCM's fresh-IV-per-call and
      auth-tag handling, that regenerate atomically invalidates the old
      token, that every mutation scopes its `WHERE` to the caller's own
      `userId`, and that no webhook secret/URL ever reaches a log call.
      Full suite green (1041 passed, 7 skipped). ASVS: new V6 section
      (Stored Cryptography), pass; V4.1.x (cross-user access), pass.\
      **Stage 6** (supply-chain, CI & dependency hygiene): no code
      findings. `.github/workflows/{ci,codeql,release}.yml`, `Dockerfile`,
      `docker-entrypoint.sh`, `pnpm-workspace.yaml`, and
      `.github/dependabot.yml` all already hardened (every action pinned
      by SHA, the published image pinned by digest and cosign-signed,
      Trivy gating both the source lockfile and the built image on
      every CI run and release, a non-root runtime user with `npm`/`npx`
      stripped). Verified live against the GitHub API: dependency graph
      and Dependabot security updates both actually enabled, zero open
      Dependabot or CodeQL alerts, branch protection matches the
      documented posture, secret scanning + push protection both on.
      Enabled Dependabot malware alerts (was off). The planned
      mechanical `/code-review max v1.0.0` pass fanned out into ~20
      parallel subagents and hit the session's rate limit before
      compiling a report; killed rather than repeated, since this
      stage's files are static config/infra the manual read-through
      already covered. ASVS: new V10 section (Malicious Code), pass.\
      **Milestone-wide mechanical code review** (`/code-review high
      v1.0.0`, commit `0050bc3`, not tied to one stage): found and fixed
      two real bugs - the same rotated-`ENCRYPTION_KEY` gap Stage 5
      fixed in `serializeToken` was unguarded at 4 more `decryptSecret`
      call sites (MFA login, disable/regenerate, enrollment confirm),
      locking out any MFA-enabled user after a key rotation instead of a
      clean "wrong code"; fixed with a shared `verifyEncryptedTotp()`
      helper (`lib/totp.ts`) that fails closed. Also a webhook self-link
      TOCTOU race letting a user link two accounts of the same source at
      once; fixed with `lockUserSource()` (since superseded, see above),
      a Postgres advisory lock matching `lib/plays.ts`'s existing
      pattern. Plus two trivial `Promise.all` efficiency fixes and 7
      smaller findings logged as follow-ups. Verified via two clean full
      local suite runs (1043/1043) and end-to-end against a live
      dev.rwnd.tv deploy. ASVS: new V11 section (Business Logic), pass.\
      **Stage 7** (close-out): added V6 (Stored Cryptography), V10
      (Malicious Code), and V11 (Business Logic) sections to
      `docs/security/asvs-l1.md`, each verified against the real ASVS
      4.0.3 requirement text. Added a dated "M4 milestone review
      close-out" update to [ADR 0007](adr/0007-security-posture.md)
      summarizing all 7 stages plus the milestone-wide pass. `docs/
      security/asvs-l1.md` stays the durable record, updated in place
      per stage rather than replaced.

- [x] **URL-encode external ids interpolated into TMDB/TVDB request paths** (2026-09-14 added, Stage 1 of the M4 review, fixed 2026-09-16)\
      `providers/tmdb.ts` and `providers/tvdb.ts` built request paths
      like `` `/tv/${externalId}` `` and `` `/series/${externalId}/extended` ``
      with no `encodeURIComponent`, for every provider client call, not
      just the webhook-driven ones. `externalId` for a webhook-triggered
      lookup ultimately traces back to attacker-controlled webhook
      payload content, so a crafted id containing `/` or `..` could
      redirect the request to a different TMDB/TVDB API path than
      intended. Narrow in practice (same fixed host, this server's own
      API key, no cross-host redirection possible), but cheap to close.\
      Fixed 2026-09-16: a new `apps/api/src/providers/api-path.ts`
      tagged template (`` apiPath`/tv/${externalId}` ``) encodes every
      interpolated value while leaving the template's own `/` separators
      alone, applied uniformly at all 16 interpolation sites across both
      provider files.

- [x] **`serializeCalendarFeed` still 500s on a since-rotated `ENCRYPTION_KEY`** (2026-09-14 added, Stage 5 of the M4 review, fixed 2026-09-16)\
      `apps/api/src/routes/tokens.ts`'s `serializeToken` and
      `apps/api/src/lib/calendar-feeds.ts`'s `serializeCalendarFeed` both
      called `decryptSecret` on a row's encrypted secret to redisplay
      it, and both would throw uncaught if `ENCRYPTION_KEY` had changed
      since that row was encrypted - a real scenario, since rotating the
      key is itself a legitimate response to a suspected compromise.
      Stage 5 fixed `serializeToken`, but `serializeCalendarFeed` needed
      a different fix shape: its wire type (`CalendarFeed.token`) was
      non-nullable, since `calendarFeeds.tokenEncrypted` itself is
      `.notNull()`.\
      Fixed 2026-09-16: chose the nullable-wire-type fork, not an
      operational "rotating the key invalidates subscriptions" stance.
      Rotating `ENCRYPTION_KEY` doesn't affect `tokenHash`, so every
      already-subscribed calendar app keeps working regardless; only
      re-display breaks, and the existing Regenerate button already
      recovers that. `CalendarFeed.token` is now `z.string().nullable()`,
      `serializeCalendarFeed` and `serializeToken` both now go through a
      new shared `tryDecryptSecret` (`lib/crypto.ts`), and `FeedRow`
      (`CalendarFeedsPanel.tsx`) shows a "regenerate to get a new URL"
      message in place of the URL/Copy/Subscribe block when `token` is
      null, mirroring `WebhookCard.tsx`'s existing precedent.

- [x] **`trakt.ts`'s `ensureFreshAccessToken` gives a cryptic error on a rotated `ENCRYPTION_KEY`** (2026-09-15 added, M4 review's milestone-wide `/code-review high` pass, fixed 2026-09-16)\
      Same unguarded-`decryptSecret` shape as the item above, but lower
      priority: `apps/api/src/import/trakt.ts`'s `ensureFreshAccessToken`
      was already inside the job runner's own try/catch, so a decrypt
      failure after a key rotation failed the import job gracefully
      rather than crashing or 500ing a live request. The gap was purely
      UX: the stored `error` message was GCM's raw auth-tag-mismatch
      text, not something that told the user to reconnect their Trakt
      account.\
      Fixed 2026-09-16: did both. A new `TraktReconnectRequiredError`
      wraps the two unguarded decrypts, caught in `runImportJob`'s
      existing catch to store a friendly reconnect message on the job
      **and** delete the `traktConnections` row, so the Import page's
      connect card flips back to "connect your account" on its next
      poll with no new endpoint needed. A genuine Trakt API error during
      refresh still surfaces as itself, unaffected.

## Documentation

- [x] **Refresh the GitHub-facing docs, and a self-hosting readiness pass** (2026-08-23 14:40 added, self-hosting pass folded in 2026-08-28, done 2026-08-30) — M3\
      Rewrote `README.md` (Status/Features reflect v1.0.0 and all of M1–M3,
      a screenshots section, fixed the `Foo` badge placeholder, corrected
      the `/api/docs`/OpenAPI and TMDB-only claims), `docs/vision.md`
      (split delivered vs. still-aspirational aims, updated the Metadata
      section for TheTVDB), `docs/ROADMAP.md` (ticked both open M3 items,
      fixed a stale "one finding left open" claim and the sort-order
      count), `CONTRIBUTING.md` and the PR template (added the missing
      `knip`/`audit` CI gates and the nine env vars the test suite needs,
      neither previously documented), and `docs/self-hosting.md` (added
      Connecting Plex / Importing from Trakt / Verifying the image
      sections, a restore procedure, and the config-table gaps found
      auditing it against `.env.example`). Added light `## Update` notes
      to ADRs 0001/0002/0005/0006/0007 where a decision's surrounding
      facts had drifted (a split `library.ts`, a second metadata
      provider, three accepted-risk rows in 0007 that were actually
      closed the next day), and fixed `docs/security/asvs-l1.md`'s
      drifted `file:line` citations by re-citing to symbols instead —
      the file already concedes its pinned commit isn't kept current, so
      a line number just guarantees the same drift again. Corrected the
      landing page's `en-GB`/`en-US` copy (still said "no tagged release
      yet, and the security review is still open," both false) and its
      `MILESTONES` array, which still marked M3 `inProgress`.\
      Built a small Playwright capture tool (`tools/screenshots/`,
      deliberately outside the pnpm workspace via its own
      `pnpm-workspace.yaml` — otherwise `pnpm install` there just
      reinstalls the whole monorepo) to generate the README's
      screenshots reproducibly: theme is a `colorScheme` context option
      (the account's theme is forced to `system` for the run), locale is
      a server-side account preference with no browser equivalent
      (`PATCH /auth/me`, restored in `finally` even on failure). Ran it
      against dev.rwnd.tv with a disposable mailinator.com account and a
      couple of logged watches; all 28 shots reviewed for redaction
      before committing.\
      Also fixed the real bug the docs-staleness surfaced:
      `docker-compose.yml` still pulled `:edge` after `v1.0.0` was
      tagged and `:latest` started pointing at the release — switched
      to `:latest`, and confirmed via the GHCR registry API that the tag
      actually resolves. Also fixed `SESSION_COOKIE_NAME` being
      documented but never passed through `docker-compose.yml`'s
      `environment:` list — set it and nothing happened. Rewrote
      `SECURITY.md`'s Supported Versions section, stale since before the
      release.\
      Verified: deployed to dev.rwnd.tv and confirmed the corrected
      landing copy live in both locales/themes; `pnpm lint`/`knip`/
      `format:check`/`typecheck`/`build` all clean. `pnpm test` ran 195
      non-DB tests clean, but the 20 API integration test files that
      need a live Postgres couldn't run in this session — the local
      WSL2 Postgres (`rwnd-tv-postgres-dev`) was up but not reachable
      from Windows (`network_mode: host`, mirrored networking not
      currently bridging the port; a pre-existing environment quirk,
      not something this pass touched). CI will run the full suite on
      push. Also could not do a literal from-scratch `docker compose
up -d` pull-based quick start test (no local Docker CLI reachable
      from this machine's shell, and an SSH-to-home-server attempt
      stalled on what looked like an interactive agent prompt) —
      confirmed instead via the dev.rwnd.tv build (same
      Dockerfile/entrypoint, current source, healthy) and a direct
      GHCR manifest check that `:latest` resolves.
- [x] **Regenerate the landing page screenshots with `tools/screenshots`** (2026-08-30 added, done 2026-08-30)\
      Generalized `tools/screenshots/capture.ts` with a `TARGET` env var
      (`docs`, the default, or `landing`) rather than writing a second
      script — same login/locale/theme/restore machinery, different
      shot list, output directory, and per-shot viewport. The landing
      page's `<Shot>` containers use `object-cover` with a fixed CSS
      `aspectRatio` per section (hero `16/8`, gallery shots `16/10`,
      import `3/2`), so each landing shot is now captured at a viewport
      matching that ratio exactly — no cropping surprises, unlike the
      docs shots which all share one viewport. Added a `season` shot
      (season 1 of whatever show the capture account's history turns
      up) alongside the existing dashboard/tv-shows/films/show-detail/
      import ones, matching `GALLERY_SHOTS` in `LandingPage.tsx`.\
      Ran it against dev.rwnd.tv with the same disposable
      mailinator.com account from the README pass, now with 5 shows and
      5 movies logged instead of 1 each (a single-poster gallery reads
      as broken, not authentic) — all 24 files landed at the exact
      paths/names `LandingPage.tsx` already expects, reviewed for
      redaction, `lint`/`knip`/`format:check`/`typecheck`/`build` all
      clean.
- [x] **Tidy up em-dash usage in the docs** (2026-08-31 18:40 added, done
      2026-08-31)\
      Reworded every em-dash into a colon, semicolon, comma, parentheses,
      or a separate sentence, matching the style already used for
      `CLAUDE.md` (`f968f3d`). No content changes. Scope: root markdown
      (README, CONTRIBUTING, SECURITY), `docs/vision.md`,
      `docs/ROADMAP.md`, `docs/self-hosting.md`, `docs/adr/*.md`,
      `docs/security/asvs-l1.md`, and `docs/TODO.md` itself (whose
      milestone-tag suffix convention got folded into the trailing date
      parenthetical instead, e.g. `(2026-08-24 added; M4)`).
      `docs/TODO_ARCHIVE.md` was deliberately left as-is: a working
      history log rather than polished documentation, and rewording 437
      occurrences of already-shipped history carried real risk of
      introducing subtle content drift for no reader benefit. Done via
      four parallel forks (root docs, vision/ROADMAP/self-hosting, the
      seven ADRs, and the 57-occurrence ASVS security doc), reviewed
      centrally before committing: confirmed zero em-dashes remained
      outside three deliberately untouched shell-comment exceptions in
      `README.md`/`CONTRIBUTING.md`, `pnpm lint`/`typecheck` both clean,
      and `prettier --check .` passing across the whole repo. Also added
      a new "Prose style in docs" convention to `CLAUDE.md` so this
      doesn't drift back in, with `docs/TODO_ARCHIVE.md` as the one
      standing exemption.
- [x] **Drop the vestigial Playwright entries in `eslint.config.js`/`.gitignore`**
      (2026-08-30 added, done 2026-08-31)\
      Both files carried `playwright-report/`/`test-results/` ignore
      patterns left over from a Playwright test suite that was planned but
      never actually added (no `e2e/` directory anywhere in the repo).
      `tools/screenshots/` does use Playwright for real, but only as a
      one-off screenshot-capture script, not a test runner, so it never
      produces either folder. Confirmed via a repo-wide grep that nothing
      else references either name and `tools/screenshots/` writes to
      neither, so this was a straightforward removal rather than a
      rework: dropped both entries from `eslint.config.js`'s `ignores`
      array and `.gitignore`'s "Test / coverage" section (leaving
      `coverage/`, which is real). `pnpm lint`/`prettier --check` both
      clean afterward.
- [x] **Instance admin contact email** (2026-09-02 added, done 2026-09-02)\
      A new `adminEmail` field on `InstanceSettings`
      (`packages/shared/src/schemas/settings.ts`, nullable, validated as
      an email address), editable from `InstanceSettingsPanel.tsx`
      (Settings page), blank by default so nothing changes for existing
      instances until an admin sets one. Public by design, not
      admin-only: it's meant to be findable by someone who needs to
      reach the instance owner, e.g. a user locked out of their account,
      the same reasoning `instanceName` already gets shown publicly for.
      Threaded into the transactional emails that name the instance and
      might plausibly prompt "who do I contact about this" (registration
      instructions, account-already-exists notice, email-changed
      notice), appended as `(contact: admin@example.com)` only when set;
      omitted entirely when null rather than showing an empty parenthetical.
- [x] **Account and Settings pages: collapsible panels, session-persisted, and a
      reorganization pass** (2026-09-02 added, done 2026-09-02)\
      Every panel on the Account, Settings and Import pages converted
      from a plain `<Card>` to a native `<details>`/`<summary>`,
      collapsed by default (James: cuts down how much scrolling either
      page needs for something usually visited for one specific
      setting), with two named exceptions left expanded by default -
      Account's Profile panel and Settings' About panel, the two most
      commonly-just-glanced-at ones. Collapsed state is remembered per
      panel in its own session cookie (`use-panel-open.ts`, reusing the
      existing `useSortCookie.ts` session-cookie precedent rather than
      introducing `localStorage` alongside it), since a client-side route
      change fully remounts these page components and would otherwise
      reset every panel back to collapsed on every single page visit.
      `ImportProgress.tsx` additionally auto-expands itself the moment an
      import job starts, regardless of its last remembered state, so a
      just-triggered import is never invisible behind a collapsed panel.\
      Alongside this: `ChangePasswordCard.tsx` retitled to "Password";
      Settings' `AboutPanel` moved to the top of that page; the two
      previously-separate "Linked accounts"/"Claim a webhook account"
      panels merged into one (see the webhook link-codes entry above),
      which needed the per-token account list on `TokensPanel.tsx`
      renamed from "Linked accounts" to "Detected accounts" to stop two
      differently-scoped panels on the same page sharing a name.

## Sensible defaults

- [x] **Default the Admin page's Users panel to expanded** (2026-09-06
      added, done 2026-09-11)

      `UsersPanel.tsx`'s `usePanelOpen('panelAdminUsers')` changed to
      `usePanelOpen('panelAdminUsers', true)`, shipped alongside the
      Instance settings/Invites panel move above rather than on its own:
      with four panels on `/admin` instead of two, one expanded-by-default
      panel earns its keep again the way it does on Settings (`AboutPanel`)
      and Account (`ProfileForm`). Users took over that slot from
      `DatabaseBackupsPanel.tsx`, whose own `usePanelOpen` call dropped its
      `true` default in the same change, keeping exactly one expanded panel
      per page.

      This explicitly reverses a 2026-09-03 decision recorded in
      `UsersPanel.tsx`'s own doc comment (James asked then for this panel
      to match the rest of the app's collapsed-by-default panels). Not an
      oversight being corrected — the page's shape changed under it (two
      more panels arrived) and the "still want this changed?" gut-check the
      original TODO item asked for came back yes.

- [x] **Default History's Filters > Type to "Watched" only** (2026-09-06 added, done 2026-09-17)

      `HistoryPage.tsx`'s Filters panel used to default to all four
      activity kinds on a first visit or cleared cookie. The fallback
      logic had since moved into the shared `use-kind-filter-cookie.ts`
      (also backing `CalendarPage.tsx`'s own filter, which needed to keep
      its existing all-on default), so it gained an optional third
      `defaultKinds` parameter (falling back to the existing "every known
      kind" behaviour when omitted) rather than hard-coding a narrower
      default into the shared hook itself.
      `use-activity-kind-filter-cookie.ts` now passes `['watch']` as that
      argument; `CalendarPage.tsx`'s direct call to the generic hook is
      untouched. The other three kinds (Rated, Watchlist, Dropped) stay
      one click away in the Filters panel, confirmed live on dev.rwnd.tv.

- [x] **Default the TV Shows and Films calendar feeds to "Include every show/film I've ever watched" only** (2026-09-06 added, done 2026-09-17)

      Both feeds' `futureOnly`/`includeAllWatched` checkboxes come
      straight from the `calendar_feeds` table's own column defaults (the
      create route inserts a new feed row without specifying either
      field) - confirmed sufficient to flip both column defaults once in
      `schema.ts` (`futureOnly` to `false`, `includeAllWatched` to `true`)
      rather than branching per feed type, matching the two items'
      shared-column relationship the original TODO already called out. A
      generated migration (`0045_optimal_ezekiel.sql`) carries the two
      `ALTER COLUMN ... SET DEFAULT` statements - new-row-only, no
      backfill, so an already-existing feed keeps whatever it was already
      set to.

      Updated the i18n copy that stated the old defaults verbatim (both
      locales) and the existing tests that asserted the old defaults or
      relied on the old default while testing something else
      (`apps/api/src/test/calendar.test.ts`) - several of those tests
      actually got simpler once "everything ever watched" became the
      default being tested against, rather than something to explicitly
      opt into first. Confirmed live on dev.rwnd.tv: both feeds show the
      new defaults and the updated description text.

## Stats

- [x] **Stats and insights** (2026-08-23 15:32 added, un-M3'd 2026-08-26, M6'd 2026-09-16, scoped 2026-09-22, done 2026-09-22)

      A new `/stats` page, built in three stages so the riskiest part (the
      runtime-estimation math behind "time watched") shipped and got
      verified before the rest layered on - full design in the M6 plan
      (`C:\Users\James\.claude\plans\wise-tinkering-charm.md`).

      Stage 1 (spine): `GET /stats/summary`, totals, time watched (own
      runtime -> per-show sibling median -> flat default fallback ladder,
      shared with `calendar/build.ts` via the new `lib/runtime.ts`),
      top-10 shows/movies, all-time only. Commits `ceb5070`/`27c8313`.

      Stage 2 (time): `GET /stats/timeline` (unscoped, fetched once,
      epoch-minute arrays so the year selector and chart bucketing both
      run client-side in the browser's own timezone), a year selector,
      an activity-over-time chart (`BarChart.tsx`, reused generically),
      and `after`/`before` scoping on `GET /stats/summary` fed by
      `date.ts`'s existing `localDayStartISO`/`localDayEndISO`. Clicking a
      year bar in the all-time view drills into that year, same as picking
      it from the dropdown.

      Stage 3 (extras): a day/hour heatmap (`WeekHourHeatmap.tsx`, a real
      `<table>` for accessibility, `color-mix` intensity ramp, count in
      `title`/`.sr-only` text only, never visible cell text), top genres
      (`BarChart.tsx`'s new `orientation: 'horizontal'`, a title's minutes
      counted toward every one of its genres, so genre-minutes sum past
      `totals.minutesWatched` by design), and a ratings histogram scoped
      by `ratedAt` rather than `watchedAt` (a year-scoped histogram isn't a
      subset of that year's watches - a one-line UI note covers it).

      Zero new npm dependencies anywhere in this milestone - every chart
      is CSS/div bars or a plain table, matching `ProgressBar.tsx`'s
      existing inline-`style` precedent, not SVG or a charting library.
      Full API + component test coverage throughout, including the
      ratedAt-vs-watchedAt scoping distinction and the year-bar click
      behavior. Each stage verified against real data on dev.rwnd.tv
      (stage 3's ratings section tested live by rating and un-rating a
      title, since the reference account itself had no ratings yet).

- [x] **No screenshot of the Stats page** (2026-09-23 added, done 2026-12-20; Not yet scheduled)

      `tools/screenshots/capture.ts`'s page list had no `/stats` entry, found
      scanning for stale docs ahead of the M6 version cut. The page worked
      fine without one; this was a visual-completeness gap, not a
      functional one. It needed a seeded reference account with enough real
      watch/rating history for the page to look representative (an empty
      Stats page screenshots badly), then a `/stats` entry added to the
      list and the tool re-run.

      Done 2026-12-20 alongside retaking every README screenshot (the old
      set predated the Stats page): a `/stats` entry that picks the
      current year first, so the activity chart shows months rather than
      one bar for a seeded account, and a fourth README row pairing Stats
      with the Movies gallery.
