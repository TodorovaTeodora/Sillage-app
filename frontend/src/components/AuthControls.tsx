import { useEffect, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import {
  loginUser,
  logoutUser,
  registerUser,
} from '../api'
import { useAuth, type AuthMode } from '../auth-context'
import { useI18n } from '../i18n'
import { CloseIcon } from './Icons'

const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d).{5,}$/

export function AuthControls() {
  const { user, prompt, setUser, openAuth, closeAuth } = useAuth()
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const mode = prompt?.mode ?? 'login'
  const open = prompt !== null

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeAuth()
    }
    window.addEventListener('keydown', closeOnEscape)
    document.body.classList.add('auth-modal-open')
    return () => {
      window.removeEventListener('keydown', closeOnEscape)
      document.body.classList.remove('auth-modal-open')
    }
  }, [closeAuth, open])

  function showAuth(nextMode: AuthMode) {
    setError('')
    setPassword('')
    openAuth(nextMode)
  }

  function switchMode(nextMode: AuthMode) {
    setError('')
    setPassword('')
    openAuth(nextMode, prompt?.message)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (mode === 'register' && !PASSWORD_PATTERN.test(password)) {
      setError(t('auth.passwordRules'))
      return
    }

    setSubmitting(true)
    setError('')
    try {
      const authenticatedUser = mode === 'register'
        ? await registerUser(email, password)
        : await loginUser(email, password)
      setUser(authenticatedUser)
      closeAuth()
      setEmail('')
      setPassword('')
      window.location.assign('/account')
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t('auth.failed'))
    } finally {
      setSubmitting(false)
    }
  }

  async function logout() {
    setError('')
    try {
      await logoutUser()
      setUser(null)
    } catch (requestError) {
      console.error('Unable to log out', requestError)
    }
  }

  return (
    <>
      <div className="auth-controls">
        {user ? (
          <>
            <a className="auth-controls__account" href="/account" title={user.email}>
              <span>{t('auth.account')}</span>
              {user.username && <small>{user.username}</small>}
            </a>
            <button type="button" className="auth-trigger" onClick={logout}>{t('auth.logout')}</button>
          </>
        ) : (
          <>
            <button type="button" className="auth-trigger" onClick={() => showAuth('login')}>
              {t('auth.login')}
            </button>
            <button
              type="button"
              className="auth-trigger auth-trigger--primary"
              onClick={() => showAuth('register')}
            >
              {t('auth.register')}
            </button>
          </>
        )}
      </div>

      {open && createPortal(
        <div
          className="auth-modal"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAuth()
          }}
        >
          <section
            className="auth-modal__panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="auth-modal-title"
          >
            <button
              type="button"
              className="auth-modal__close"
              aria-label={t('common.close')}
              onClick={closeAuth}
            >
              <CloseIcon />
            </button>
            <span className="section-kicker">{t('auth.accountKicker')}</span>
            <h2 id="auth-modal-title">
              {mode === 'register' ? t('auth.createAccount') : t('auth.welcomeBack')}
            </h2>
            {prompt.message && (
              <p className="auth-modal__notice">{prompt.message}</p>
            )}
            <div className="auth-modal__tabs" role="tablist" aria-label={t('auth.authentication')}>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => switchMode('login')}
              >
                {t('auth.login')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => switchMode('register')}
              >
                {t('auth.register')}
              </button>
            </div>
            <form onSubmit={submit}>
              <label>
                <span>{t('auth.email')}</span>
                <input
                  type="email"
                  value={email}
                  autoComplete="email"
                  required
                  maxLength={254}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label>
                <span>{t('auth.password')}</span>
                <input
                  type="password"
                  value={password}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                  maxLength={72}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              {mode === 'login' && (
                <a className="auth-modal__forgot" href="/forgot-password">
                  {t('auth.forgotPassword')}
                </a>
              )}
              {mode === 'register' && (
                <p className="auth-modal__help">{t('auth.passwordRules')}</p>
              )}
              {error && <p className="auth-modal__error" role="alert">{error}</p>}
              <button className="auth-modal__submit" type="submit" disabled={submitting}>
                {submitting
                  ? t('auth.pleaseWait')
                  : mode === 'register' ? t('auth.createAccountAction') : t('auth.login')}
              </button>
            </form>
          </section>
        </div>,
        document.body,
      )}
    </>
  )
}
