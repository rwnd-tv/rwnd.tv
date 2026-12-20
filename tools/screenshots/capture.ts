/**
 * Captures the screenshots README.md embeds against a running rwnd.tv
 * instance, written to docs/screenshots/.
 *
 * Usage:
 *   BASE_URL=https://dev.rwnd.tv EMAIL=you@example.com PASSWORD=... pnpm start
 *
 * BASE_URL defaults to http://localhost:3000. Use a dedicated account with a
 * small, curated watch history you're comfortable putting in a public repo
 * forever — not a personal account. See README.md.
 *
 * Logs in once and reuses that session (via storageState) across every
 * locale/theme context instead of logging in per-context — the login route
 * is rate-limited (10/15min), and one login per run instead of six keeps a
 * rerun from eating into that limit.
 *
 * Locale is a server-side account preference
 * (`PATCH /api/v1/auth/me`, apps/api/src/routes/auth.ts), not a browser
 * setting — apps/web/src/components/PreferencesEffect.tsx applies it via
 * `i18n.changeLanguage`, so there's no client-only equivalent. All shots for
 * one locale are captured before switching to the next, and the account's
 * original locale/theme are restored in `finally` — even on a failed run —
 * so a broken capture can't leave the account stuck in the wrong language.
 *
 * Theme, by contrast, is just `prefers-color-scheme`
 * (apps/web/src/index.css:24) as long as the account's theme preference is
 * `system` — so it's driven by Playwright's `colorScheme` context option
 * with no account mutation needed. The account's theme is force-set to
 * `system` for the duration of the run (and restored after) precisely so
 * that trick works regardless of what the account had it set to before.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright'
import sharp from 'sharp'

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:3000'
const EMAIL = requireEnv('EMAIL')
const PASSWORD = requireEnv('PASSWORD')

const OUT_DIR = path.resolve(fileURLToPath(import.meta.url), '../../../docs/screenshots')

// Captured at 2x and downsampled back to each shot's own width below —
// supersampled antialiasing, not a size change.
const CAPTURE_SCALE = 2

const LOCALES = ['en-GB', 'en-US'] as const
type Locale = (typeof LOCALES)[number]
const THEMES = ['light', 'dark'] as const
type Theme = (typeof THEMES)[number]

interface Viewport {
  width: number
  height: number
}

interface Shot {
  name: string
  path: string
  viewport: Viewport
  /** Extra settle time beyond `networkidle`, for a query that resolves
   * and re-renders just after the last request finishes. */
  settleMs?: number
  /** Puts the page into the state worth showing, after it loads. */
  prepare?: (page: Page) => Promise<void>
}

interface Preferences {
  locale: Locale
  theme: string
}

function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`Missing required env var ${name} — see this file's usage comment.`)
  return value
}

async function login(context: BrowserContext): Promise<void> {
  const res = await context.request.post('/api/v1/auth/login', {
    data: { email: EMAIL, password: PASSWORD },
  })
  if (!res.ok()) {
    throw new Error(`Login failed: ${res.status()} ${await res.text()}`)
  }
}

async function getPreferences(context: BrowserContext): Promise<Preferences> {
  const res = await context.request.get('/api/v1/auth/me')
  if (!res.ok()) throw new Error(`GET /auth/me failed: ${res.status()}`)
  const body = (await res.json()) as Preferences
  return { locale: body.locale, theme: body.theme }
}

async function setPreferences(context: BrowserContext, prefs: Preferences): Promise<void> {
  const res = await context.request.patch('/api/v1/auth/me', { data: prefs })
  if (!res.ok()) {
    throw new Error(`PATCH /auth/me failed: ${res.status()} ${await res.text()}`)
  }
}

/**
 * Finds a real show slug from the account's own watch history, rather than
 * hardcoding a title that might not exist on whichever instance this runs
 * against. Returns undefined (and the show-detail shot is skipped) if
 * the account hasn't logged any watches yet.
 */
/** Prefers a show with more than one season: a single-season show's
 * season page looks the same as its show page, and the show-detail shot
 * itself is more representative of the app with a season selector that
 * actually has something to select. Checks each show's own detail (the
 * list response doesn't carry a season count) in list order, capped so a
 * large library doesn't turn this into one request per show; falls back to
 * the first show outright if none of those qualify or nothing has more than
 * one season yet. */
async function findShowSlug(context: BrowserContext): Promise<string | undefined> {
  const res = await context.request.get('/api/v1/library/shows')
  if (!res.ok()) return undefined
  const body = (await res.json()) as { shows: { slug: string }[] }
  const first = body.shows[0]?.slug
  if (!first) return undefined

  const CANDIDATE_LIMIT = 20
  for (const { slug } of body.shows.slice(0, CANDIDATE_LIMIT)) {
    const detailRes = await context.request.get(`/api/v1/library/shows/${slug}`)
    if (!detailRes.ok()) continue
    const detail = (await detailRes.json()) as { seasons: unknown[] }
    if (detail.seasons.length > 1) return slug
  }
  console.warn('No show with more than one season found; using the first show instead.')
  return first
}

// Deliberately narrower than a typical desktop viewport: the sidebar is a
// fixed width, so a wide capture leaves a lot of empty gutter on
// lightly-populated pages, and a screenshot this size gets squeezed into a
// README table column a fraction of its width anyway — capturing narrower
// means less downscaling there, so text ends up more legible, not less.
// Comfortably above the app's sm: (640px) breakpoint where the sidebar
// switches to its mobile overlay behavior.
const VIEWPORT: Viewport = { width: 1120, height: 760 }

function buildShots(showSlug: string | undefined): Shot[] {
  const shots: Shot[] = [
    { name: 'dashboard', path: '/dashboard', viewport: VIEWPORT, settleMs: 500 },
    { name: 'shows', path: '/shows', viewport: VIEWPORT, settleMs: 500 },
    { name: 'movies', path: '/movies', viewport: VIEWPORT, settleMs: 500 },
    { name: 'history', path: '/history', viewport: VIEWPORT, settleMs: 500 },
    // Lands on whichever view the account's own `rwnd_calendar_view`
    // session cookie last selected, and a fresh capture context has
    // none, so this is always the default (Agenda since 2026-09-09).
    { name: 'calendar', path: '/calendar', viewport: VIEWPORT, settleMs: 700 },
    // Charts render after their queries resolve, hence the longer settle.
    {
      name: 'stats',
      path: '/stats',
      viewport: VIEWPORT,
      settleMs: 1000,
      // "All time" draws one bar per year, and a seeded account's history
      // all falls in the last year or so; a single year shows one per month.
      prepare: async (page) => {
        await page
          .getByRole('combobox', { name: 'Year' })
          .selectOption(String(new Date().getFullYear()))
        await page.waitForLoadState('networkidle')
      },
    },
    { name: 'import', path: '/import', viewport: VIEWPORT, settleMs: 300 },
    // Whole /settings page — includes the Webhooks panel the "Connecting
    // Plex" doc section needs. Deliberately never creates a webhook here:
    // a freshly created one opens its own card automatically, and that
    // card shows its (now durably re-copyable, not one-time) URL, which is
    // not something that belongs in a screenshot committed to a public
    // repo forever. With no webhook just-created, every existing one stays
    // in its default collapsed state, so the panel only ever shows
    // names/dates, never a URL.
    { name: 'settings-webhooks', path: '/settings', viewport: VIEWPORT, settleMs: 300 },
  ]
  if (showSlug) {
    shots.push({
      name: 'show-detail',
      path: `/shows/${showSlug}`,
      viewport: VIEWPORT,
      settleMs: 500,
    })
  } else {
    console.warn('No watched show on this account — skipping the show-detail shot.')
  }
  return shots
}

async function saveWebp(
  png: Buffer,
  filename: string,
  width: number,
): Promise<void> {
  const webp = await sharp(png).resize({ width }).webp({ quality: 82 }).toBuffer()
  await writeFile(path.join(OUT_DIR, filename), webp)
}

type StorageState = Awaited<ReturnType<BrowserContext['storageState']>>

async function captureLocaleTheme(
  browser: Browser,
  storageState: StorageState,
  locale: Locale,
  theme: Theme,
  shots: Shot[],
): Promise<void> {
  const context = await browser.newContext({
    baseURL: BASE_URL,
    deviceScaleFactor: CAPTURE_SCALE,
    colorScheme: theme,
    storageState,
  })
  try {
    await setPreferences(context, { locale, theme: 'system' })

    const page = await context.newPage()
    for (const shot of shots) {
      await page.setViewportSize(shot.viewport)
      await page.goto(shot.path)
      await page.waitForLoadState('networkidle')
      if (shot.prepare) await shot.prepare(page)
      if (shot.settleMs) await page.waitForTimeout(shot.settleMs)
      const png = await page.screenshot()
      const filename = `${shot.name}-${locale}-${theme}.webp`
      await saveWebp(png, filename, shot.viewport.width)
      console.log(`Captured ${filename}`)
    }
  } finally {
    await context.close()
  }
}

async function main(): Promise<void> {
  await mkdir(OUT_DIR, { recursive: true })

  const browser = await chromium.launch()
  const setupContext = await browser.newContext({ baseURL: BASE_URL })
  await login(setupContext)
  const original = await getPreferences(setupContext)
  const showSlug = await findShowSlug(setupContext)
  // Authenticate once and reuse the session cookie for every context below —
  // one login instead of one per locale/theme combination (+ restore), so a
  // run doesn't eat into the login rate limit (10/15min, ASVS V2.2.1) on its
  // own and can be rerun back-to-back without waiting one out.
  const storageState = await setupContext.storageState()
  await setupContext.close()

  const shots = buildShots(showSlug)

  try {
    for (const locale of LOCALES) {
      for (const theme of THEMES) {
        await captureLocaleTheme(browser, storageState, locale, theme, shots)
      }
    }
  } finally {
    try {
      const restoreContext = await browser.newContext({ baseURL: BASE_URL, storageState })
      await setPreferences(restoreContext, original)
      await restoreContext.close()
      console.log(`Restored account preferences: locale=${original.locale} theme=${original.theme}`)
    } catch (err) {
      console.error(
        'Failed to restore original account preferences — check it by hand in Account/Settings:',
        err,
      )
      process.exitCode = 1
    }
    await browser.close()
  }
}

await main()
