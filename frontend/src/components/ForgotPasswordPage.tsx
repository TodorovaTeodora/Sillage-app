import { useState, type FormEvent } from 'react'
import { requestPasswordReset, resetPassword } from '../api'
import { useAuth } from '../auth-context'
import { useI18n } from '../i18n'
import { AuthControls } from './AuthControls'
import { LanguageSwitcher } from './LanguageSwitcher'

const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d).{5,}$/

type ResetStage = 'request' | 'reset' | 'success'

export function ForgotPasswordPage() {
  const { openAuth } = useAuth()
  const { t } = useI18n()
  const [stage, setStage] = useState<ResetStage>('request')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError('')
    try {
      const result = await requestPasswordReset(email)
      setMessage(result)
      setStage('reset')
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : t('forgot.sentError'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!PASSWORD_PATTERN.test(newPassword)) {
      setError(t('auth.passwordRules'))
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await resetPassword(email, code, newPassword)
      setStage('success')
      setMessage(t('forgot.success'))
      setCode('')
      setNewPassword('')
    } catch (requestError) {
      setError(
        requestError instanceof Error ? requestError.message : t('forgot.resetError'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="app-shell forgot-password-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label={t('common.sillageHome')}>
          <span className="brand__mark">S</span>
          <span className="brand__name">Sillage</span>
        </a>
        <div className="detail-page__actions">
          <LanguageSwitcher />
          <AuthControls />
        </div>
      </header>

      <main className="forgot-password-page__main">
        <section className="forgot-password-card">
          <span className="section-kicker">{t('forgot.kicker')}</span>
          <h1>{t('forgot.title')}</h1>

          {stage === 'request' && (
            <>
              <p>{t('forgot.instructions')}</p>
              <form onSubmit={sendCode}>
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
                {error && <p className="forgot-password-card__error" role="alert">{error}</p>}
                <button type="submit" disabled={submitting}>
                  {submitting ? t('forgot.sending') : t('forgot.sendCode')}
                </button>
              </form>
            </>
          )}

          {stage === 'reset' && (
            <>
              <p>{message}</p>
              <form onSubmit={changePassword}>
                <label>
                  <span>{t('auth.email')}</span>
                  <input type="email" value={email} disabled />
                </label>
                <label>
                  <span>{t('forgot.code')}</span>
                  <input
                    type="text"
                    value={code}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    minLength={6}
                    maxLength={6}
                    pattern="\d{6}"
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
                  />
                </label>
                <label>
                  <span>{t('account.newPassword')}</span>
                  <input
                    type="password"
                    value={newPassword}
                    autoComplete="new-password"
                    required
                    maxLength={72}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                </label>
                <p className="forgot-password-card__help">{t('auth.passwordRules')}</p>
                {error && <p className="forgot-password-card__error" role="alert">{error}</p>}
                <button type="submit" disabled={submitting}>
                  {submitting ? t('forgot.resetting') : t('forgot.resetPassword')}
                </button>
                <button
                  type="button"
                  className="forgot-password-card__secondary"
                  disabled={submitting}
                  onClick={() => {
                    setStage('request')
                    setMessage('')
                    setError('')
                  }}
                >
                  {t('forgot.sendAnother')}
                </button>
              </form>
            </>
          )}

          {stage === 'success' && (
            <div className="forgot-password-card__success">
              <p>{message}</p>
              <button type="button" onClick={() => openAuth('login')}>{t('auth.login')}</button>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
