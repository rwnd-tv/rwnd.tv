# syntax=docker/dockerfile:1.7

# Alpine pinned to 3.24 in both stages: 3.25 (node:26-alpine from 4 Dec 2026)
# dropped postgresql16-client, which the runtime stage needs for pg_dump
# against Postgres 16 servers (see the apk add line below). Unpin once 16
# support is dropped; see "Drop the Postgres 16 client" in docs/TODO.md.
FROM node:26-alpine3.24 AS base
RUN npm install -g corepack@latest && corepack enable
WORKDIR /app

# --- deps: install once, cached as long as package.json files don't change ---
FROM base AS deps
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/db/package.json packages/db/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# --- build: compile the SPA and bundle the API, then extract deployable subsets ---
FROM deps AS build
COPY . .
RUN pnpm --filter @rwnd/web build
RUN pnpm --filter @rwnd/api build
RUN pnpm --filter @rwnd/api deploy --prod --legacy /out/api
RUN pnpm --filter @rwnd/db deploy --prod --legacy /out/db

# --- runtime: just the two deployable subsets, the built SPA, and Node ---
FROM node:26-alpine3.24 AS runtime
# The app's user, created first and with fixed IDs, because the volumes
# (/data/backups, /data/db-backups) are owned by 100:101 on existing installs.
# With -S alone the IDs depend on which system users the packages below add:
# busybox 1.37.0-r32 added klogd, which took 100:101 and pushed rwnd to
# 101:102 in the 1.3.14 image, so it couldn't write its own backups. If
# either ID is ever taken first, addgroup/adduser fail the build.
RUN addgroup -S -g 101 rwnd && adduser -S -u 100 -G rwnd rwnd
# apk upgrade: picks up patched OS packages (e.g. libcrypto3/libssl3) ahead of
# the next node:26-alpine release — this is what the CI/release Trivy scans
# check for (M3 security review, F-19). Also drop the base image's bundled
# npm/npx: the entrypoint only ever runs tsx/node (see docker-entrypoint.sh),
# so npm is unused dead weight here that otherwise carries its own CVEs.
RUN apk upgrade --no-cache && \
    rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx
# pg_dump, for the scheduled whole-database backup
# (apps/api/src/lib/database-backup.ts, docs/adr/0008-database-backups.md).
#
# All three majors, not one, because pg_dump's compatibility is directional
# BOTH ways and a single client gets one of them wrong:
#   - it refuses to read a server NEWER than itself, and
#   - its output targets a server of its own version or newer, so a dump
#     from a newer client fails to restore into an older server (pg_dump 17+
#     emits `SET transaction_timeout`, which pre-17 servers reject).
# So the job probes the server's major version at runtime and execs the
# matching binary from /usr/libexec/postgresqlNN/pg_dump. ~9.4MB for all
# three. Add the next major here when alpine gains it.
RUN apk add --no-cache postgresql16-client postgresql17-client postgresql18-client
WORKDIR /app

COPY --from=build /out/api ./api
COPY --from=build /out/db ./db
COPY --from=build /app/apps/web/dist ./api/public
COPY docker-entrypoint.sh ./docker-entrypoint.sh
RUN chmod +x ./docker-entrypoint.sh && chown -R rwnd:rwnd /app

USER rwnd
WORKDIR /app/api
ENV NODE_ENV=production
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=5 \
    CMD node -e "fetch('http://localhost:3000/api/v1/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

ENTRYPOINT ["/app/docker-entrypoint.sh"]
