# Working conventions for rwnd.tv

## Contact / identity

Use **james.bulman@rwnd.tv** for any public-facing contact address in this
repo (CODE_OF_CONDUCT.md, SECURITY.md, package metadata, etc.), never the
project owner's personal email. This is a project with its own identity;
keep it separate from the person building it.

## Deploying to dev.rwnd.tv

**No git commit or push is needed to deploy to dev.** `rwnd-tv-dev` builds
from the working copy on Mini-PC-Server (`~/projects/rwnd.tv`),
uncommitted edits included, not from a pushed/pulled image. Never gate a
dev deploy on committing first, and never ask whether to commit first
before offering to deploy to dev. To deploy the current working copy, on
Mini-PC-Server:

```
cd /srv/docker && docker compose build rwnd-tv-dev && docker compose up -d rwnd-tv-dev
```

Notes:

- Prod (`rwnd-tv`) and dev (`rwnd-tv-dev`) both live in Mini-PC-Server's
  shared `/srv/docker/docker-compose.yaml`, on loopback ports 93 and 94
  behind Nginx Proxy Manager. That file runs every service on the
  machine, so always name the service: never a bare
  `docker compose up -d`.
- Both instances' databases run Postgres 18 (`postgres:18-alpine`). The
  test suite and CI still use Postgres 16 until the "Drop the Postgres
  16 client" item in `docs/TODO.md` is done.
- The container's entrypoint runs DB migrations automatically on start, so
  schema changes deploy correctly too; no separate migration step.
- Committing/pushing is a separate, later decision, batched to end of
  session, always with its own explicit go-ahead. Deploying to dev is not
  that decision; do it freely to verify a change actually works.

## Deploying to rwnd.tv (prod)

Unlike dev, this one goes through the real published image, and needs a
real release cut first. A plain push to `main` only moves the `edge`
image tag; `latest` (and prod, which is pinned to a specific digest, not
a floating tag) only updates on a version tag push:

1. Before bumping the version, scan `README.md`, `docs/self-hosting.md`,
   `CONTRIBUTING.md`, relevant ADRs, `docs/screenshots/`, and the landing
   page copy for anything that's gone stale relative to the commits since
   the last tag (a version number baked into prose, a milestone claim
   that's since moved, a feature description missing something that
   shipped). Flag it and ask whether to update first, rather than cutting
   the version and coming back to docs afterward. A quick scan is enough;
   it doesn't need a full research pass unless something looks genuinely
   off.
2. Bump the `version` field in all five `package.json` files (root,
   `apps/api`, `apps/web`, `packages/db`, `packages/shared`) to the same
   new version, commit as "Bump version to X.Y.Z", tag that commit
   `vX.Y.Z`, push both the commit and the tag.
3. Wait for the tag-triggered Release workflow to finish (`gh run watch
<run-id> --exit-status`, or `gh run list` to find it): it builds,
   scans, signs, and publishes the new image, and moves `latest`.
4. Verify the published image is actually signed by this repo's own
   release workflow before touching prod. See
   `docs/self-hosting.md#verifying-the-image` for the exact `cosign
verify` command. cosign isn't installed everywhere; if missing on
   Mini-PC-Server, install to `~/bin/cosign` (a user-writable path, since
   `sudo` isn't available non-interactively over SSH) rather than skip
   the check.
5. Prod's `rwnd-tv` service lives in Mini-PC-Server's single shared
   `/srv/docker/docker-compose.yaml` (alongside every other service
   there, so edit only the one `image:` line), pinned by digest rather
   than by a floating tag: a digest can't be silently swapped out from
   under the running container the way even `:latest` itself could be,
   matching the cosign verification's own point. Resolve the digest from
   a real semver-tagged release, not from `:edge` alone: the release
   workflow's GHCR cleanup job prunes untagged images, and an
   edge-only digest has already caused a near-miss once (see the
   `cleanup` job's comment in `.github/workflows/release.yml`). Get the
   new digest from either the
   `cosign verify` output or `docker buildx imagetools inspect
ghcr.io/rwnd-tv/rwnd.tv:X.Y.Z`, replace the old digest in that one
   `image:` line, then:

   ```
   cd /srv/docker && docker compose pull rwnd-tv && docker compose up -d rwnd-tv
   ```

   `/srv/docker` is a git repository, and the nightly job (below)
   refuses to deploy while it has uncommitted changes, so don't leave
   the digest edit uncommitted there.

Deploy to dev the same way afterward (see above) so both instances track
the same released version, not just prod.

## Nightly maintenance job

A job on Mini-PC-Server runs every morning at 05:00 UK time (documented
in the private home-server repo, `rwnd-nightly.md`). James set it up and
authorised what it does:

- merges Dependabot's patch and minor PRs once CI passes (majors only
  when they fix a security alert);
- when one fails for a real reason, has Claude push a fix commit to that
  Dependabot branch, which merges on a later night if CI passes;
- when a security alert closed, cuts a patch release ("Bump version to
  X.Y.Z" plus tag) and deploys it to prod and dev, rolling prod back
  automatically if it isn't healthy; otherwise deploys dev only;
- suggests a prod release, in the report and its subject, when a major
  update to something prod runs has waited 7 days, or any other change to
  what prod runs has waited 30. It never cuts that release itself: James
  asks for it, and it follows "Deploying to rwnd.tv (prod)" above;
- emails James a report every night.

Its commits, tags and prod digest changes are expected, not surprises.
After a prod deploy it commits the new image digest to the `/srv/docker`
git repository.

It only releases or deploys when `~/projects/rwnd.tv` is clean, on
`main` and has no unpushed commits, and when `/srv/docker` has no other
uncommitted changes. A session that leaves work uncommitted overnight in
either place makes it skip its deploys (it says so in the report and
tries again the next night).

## Closing out a milestone

Before marking a milestone `✅ done` in `docs/ROADMAP.md`, run both a code
review and a security review over everything that shipped for it, not just
whatever the last individual commit happened to be. M3 already did this
(see its "Code review & tidy-up pass" and "Full security review" bullets
in `docs/ROADMAP.md`, and [ADR 0007](docs/adr/0007-security-posture.md));
this makes it a standing rule for every milestone after M3 too, not a
one-off M3 thing.

Use `/code-review` and `/security-review`. Scope the review to the diff
since the milestone actually started (the previous milestone's closing
commit, or the last version tag, whichever is the better base), not just
"the current diff," since a milestone almost always spans many commits.
`/code-review ultra` is billed and multi-agent, so ask before running that
variant rather than defaulting to it.

If the milestone review is split into multiple subsystem stages spanning
several sessions (as M4's was), remember that `/code-review` always diffs
the full `<base-ref>...HEAD` range, not just the files a given stage cares
about: there's no path filter. Running it once per stage therefore
re-reviews the entire milestone's diff every time, which is redundant and,
at `max` level, can fan out into a large number of parallel subagents on
a big diff. To avoid burning a large amount of usage for little marginal
value (this happened once, 2026-09-15, and exhausted a full session usage
limit for zero usable output after hitting a rate limit mid-run):

- Run the mechanical `/code-review` pass **at most once per milestone**
  (covering the whole range), not once per stage. Each stage still gets
  its own manual ASVS-style pass; only the mechanical bug/cleanup pass
  needs to be milestone-wide and singular.
- Default to `high`, not `max`, for that pass: `max`'s heavy multi-agent
  fan-out is rarely worth it once the manual per-stage passes are doing
  the deep-dive work anyway.
- Skip the mechanical pass entirely for a stage whose surface is mostly
  static config/infra (CI workflows, Dockerfile, IaC) — a manual
  read-through plus checking live state (GitHub API/settings, deployed
  config) against the docs' claims finds more there than a generic
  bug-hunt would.
- Before launching any of this, say so explicitly (diff size, level,
  that it runs as a background multi-agent operation) and wait for a
  go-ahead, the same bar as commit/push permission: don't just start it
  on a general "continue the review."
- If a subagent reports hitting concurrency or rate limits, treat that as
  an immediate stop-and-reassess signal rather than continuing to wait.

Log whatever the reviews turn up: fix it inline before closing the
milestone, or record it as a follow-up in `docs/TODO.md` /
`docs/ROADMAP.md`, same as M3's own pass did. Don't let a review with open
findings block marking the milestone done if the findings themselves are
better tracked as follow-up work; the point is that the review happened
and its output was captured, not that everything it finds gets fixed
before the checkbox flips.

## Prose style in docs

Don't use em-dashes (—) in `docs/`, root-level markdown (README.md,
CONTRIBUTING.md, SECURITY.md, CODE_OF_CONDUCT.md), or this file. Use a
colon, semicolon, comma, parentheses, or a separate sentence instead,
whichever reads best for the specific sentence. Source code comments are
exempt; this is about reader-facing documentation, not internal notes.

`docs/TODO_ARCHIVE.md` is a working history log rather than polished
documentation and is exempt. `docs/TODO.md` is not exempt: it's actively
read, so it follows the same rule as everything else above, including
its milestone-tag convention (see that file's "Format" section), which
already avoids em-dashes.

## Public-facing design surfaces

An earlier version of the landing page converged too closely, in
structure and visual treatment, on another project's marketing site.
Unintentional, no copied text or code, but close enough to be worth
avoiding going forward.

Before a new marketing/landing surface (or a substantial redesign of an
existing one) is hand-off-integrated from Claude Design (or any other
AI-generated draft) into the app, check it against comparable existing
projects: structure and section order, not just copy. Change anything
that reads as a close match before it ships, not after. Do this as a
fresh check each time rather than by keeping a standing list anywhere,
public or private; the check is a one-off step in the process, not an
artifact to maintain.

The landing page is the obvious case, but the same risk applies to any
other public-facing surface built the same way with little existing
precedent in this app to anchor it: the README's structure, an
onboarding flow, and so on.
