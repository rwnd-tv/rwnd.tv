import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api-client.js'
import { useSetupStatus } from '../lib/use-setup-status.js'
import { usePublicSettings } from '../lib/use-public-settings.js'
import { useAuth } from '../lib/use-auth.js'
import { resetAuthCache } from '../lib/reset-auth-cache.js'
import { REPO_URL } from '../lib/repo-url.js'
import { Card } from '../components/ui/Card.js'
import { Field } from '../components/ui/Field.js'
import { Button } from '../components/ui/Button.js'
import { Spinner } from '../components/ui/Spinner.js'

/** `next` comes from `ProtectedRoute.tsx`'s redirect — only ever trusted
 * when it's a plain in-app path. A `next` starting with `//` is
 * protocol-relative (browsers treat it as `https://<that host>`, not a
 * path on this origin), and anything not starting with `/` at all could
 * be an absolute URL to somewhere else entirely — both rejected in favour
 * of the same `/dashboard` fallback as no `next` at all, rather than ever
 * navigating off whatever the login flow was actually asked to return to. */
function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/dashboard'
  return raw
}

/** The name, tagline and repo link around the sign-in card. This is the first
 * page a signed-out visitor sees, so it has to say what the site is. Every
 * self-hosted instance shows it, so the text describes the software, not any
 * one instance. */
function LoginFrame({ isPrivate, children }: { isPrivate: boolean; children: ReactNode }) {
  const { t } = useTranslation()
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 px-4 py-8">
      <div className="flex flex-col items-center gap-1.5 text-center">
        <div className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-8 w-8 shrink-0" />
          <span className="text-xl font-bold">{t('app.name')}</span>
        </div>
        <p className="text-sm text-[var(--color-fg-muted)]">{t('app.tagline')}</p>
      </div>
      {children}
      <div className="max-w-sm text-center text-xs leading-relaxed text-[var(--color-fg-muted)]">
        <p>
          {t('login.about')}{' '}
          <a href={REPO_URL} className="underline hover:text-[var(--color-fg)]">
            {t('login.repoLink')}
          </a>
        </p>
        {isPrivate && <p>{t('login.privateInstance')}</p>}
      </div>
    </div>
  )
}

export function LoginPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  const queryClient = useQueryClient()
  const { user, isLoading: authLoading } = useAuth()
  const { data: setupStatus, isLoading: setupLoading } = useSetupStatus()
  const { data: settings } = usePublicSettings()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  // Set once POST /auth/login reports mfaRequired — switches the form to
  // the second step (a code, not email/password again) rather than
  // routing to a separate page, since the two steps share this same
  // "logging in" moment.
  const [challengeToken, setChallengeToken] = useState<string>()
  const [code, setCode] = useState('')

  async function onLoggedIn() {
    // See LogoutButton.tsx's handleLogout for why this is removeQueries on
    // everything else + a plain invalidate on auth/me, not clear().
    // Covers reaching /login without going through the logout button
    // too (e.g. a session that expired server-side).
    await resetAuthCache(queryClient)
    void navigate(next)
  }

  const login = useMutation({
    mutationFn: () => api.auth.login({ email, password }),
    onSuccess: async (result) => {
      if ('mfaRequired' in result) {
        setChallengeToken(result.challengeToken)
        setError(undefined)
        return
      }
      await onLoggedIn()
    },
    onError: (err) =>
      setError(err instanceof ApiError ? err.message : t('common.somethingWentWrong')),
  })

  const loginMfa = useMutation({
    mutationFn: () => api.auth.loginMfa({ challengeToken: challengeToken!, code }),
    onSuccess: onLoggedIn,
    onError: (err) =>
      setError(err instanceof ApiError ? t('login.mfaError') : t('common.somethingWentWrong')),
  })

  if (setupLoading || authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label={t('common.loading')} />
      </div>
    )
  }
  if (setupStatus?.required) return <Navigate to="/setup" replace />
  if (user) return <Navigate to={next} replace />

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    login.mutate()
  }

  function handleMfaSubmit(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    loginMfa.mutate()
  }

  const isPrivate = settings?.registrationMode === 'closed'

  if (challengeToken) {
    return (
      <LoginFrame isPrivate={isPrivate}>
        <Card className="w-full max-w-sm">
          <h1 className="mb-2 text-xl font-semibold">{t('login.mfaTitle')}</h1>
          <p className="mb-6 text-sm text-[var(--color-fg-muted)]">{t('login.mfaDescription')}</p>
          <form onSubmit={handleMfaSubmit} className="flex flex-col gap-4">
            <Field
              label={t('login.mfaCode')}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              autoFocus
              error={error}
            />
            <Button type="submit" isLoading={loginMfa.isPending}>
              {t('login.mfaSubmit')}
            </Button>
            <button
              type="button"
              className="self-start text-sm text-[var(--color-primary)] underline"
              onClick={() => {
                setChallengeToken(undefined)
                setCode('')
                setError(undefined)
              }}
            >
              {t('login.mfaBack')}
            </button>
          </form>
        </Card>
      </LoginFrame>
    )
  }

  return (
    <LoginFrame isPrivate={isPrivate}>
      <Card className="w-full max-w-sm">
        <h1 className="mb-6 text-xl font-semibold">{t('login.title')}</h1>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Field
            label={t('login.email')}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
          <Field
            label={t('login.password')}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            error={error}
          />
          {settings?.emailConfigured && (
            <Link
              to="/forgot-password"
              className="self-start text-sm text-[var(--color-primary)] underline"
            >
              {t('login.forgotPasswordLink')}
            </Link>
          )}
          <Button type="submit" isLoading={login.isPending}>
            {t('login.submit')}
          </Button>
        </form>
        {settings && settings.registrationMode !== 'closed' && settings.emailConfigured && (
          <p className="mt-4 text-sm text-[var(--color-fg-muted)]">
            {t('login.registerPrompt')}{' '}
            <Link to="/register" className="text-[var(--color-primary)] underline">
              {t('login.registerLink')}
            </Link>
          </p>
        )}
      </Card>
    </LoginFrame>
  )
}
