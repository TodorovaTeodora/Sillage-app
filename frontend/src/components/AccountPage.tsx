import { useEffect, useState, type FormEvent } from 'react'
import {
  ApiError,
  getAccountProfile,
  updateAccountPassword,
  updateAccountProfile,
} from '../api'
import { useAuth } from '../auth-context'
import { useI18n } from '../i18n'
import type { AccountProfile } from '../types'
import { AuthControls } from './AuthControls'
import { DesignersIcon, HeartIcon, StoreIcon } from './Icons'
import { LanguageSwitcher } from './LanguageSwitcher'

const PASSWORD_PATTERN = /^(?=.*[A-Z])(?=.*\d).{5,}$/

const emptyProfile = {
  username: '',
  country: '',
  city: '',
}

export function AccountPage() {
  const { user, ready, setUser, openAuth } = useAuth()
  const { t } = useI18n()
  const [profile, setProfile] = useState(emptyProfile)
  const [loaded, setLoaded] = useState(false)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [profileError, setProfileError] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')

  useEffect(() => {
    if (!ready || !user) return
    const controller = new AbortController()
    getAccountProfile(controller.signal)
      .then((account: AccountProfile) => {
        setProfile({
          username: account.username ?? '',
          country: account.country ?? '',
          city: account.city ?? '',
        })
        setLoaded(true)
      })
      .catch((requestError: Error) => {
        if (requestError.name === 'AbortError') return
        if (requestError instanceof ApiError && requestError.status === 401) {
          setUser(null)
          openAuth('login', t('auth.accountRequired'))
          return
        }
        setProfileError(requestError.message)
      })
    return () => controller.abort()
  }, [openAuth, ready, setUser, t, user])

  async function saveProfile(nextProfile = profile) {
    setSavingProfile(true)
    setProfileError('')
    setProfileMessage('')
    try {
      const updated = await updateAccountProfile(nextProfile)
      setProfile({
        username: updated.username ?? '',
        country: updated.country ?? '',
        city: updated.city ?? '',
      })
      setUser({ email: updated.email, username: updated.username })
      setProfileMessage(t('account.updated'))
    } catch (requestError) {
      setProfileError(
        requestError instanceof Error ? requestError.message : t('account.updateError'),
      )
    } finally {
      setSavingProfile(false)
    }
  }

  function submitProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void saveProfile()
  }

  function clearProfile() {
    setProfile(emptyProfile)
    void saveProfile(emptyProfile)
  }

  async function submitPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!PASSWORD_PATTERN.test(newPassword)) {
      setPasswordError(t('auth.passwordRules'))
      return
    }
    setSavingPassword(true)
    setPasswordError('')
    setPasswordMessage('')
    try {
      await updateAccountPassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setPasswordMessage(t('account.passwordChanged'))
    } catch (requestError) {
      setPasswordError(
        requestError instanceof Error ? requestError.message : t('account.passwordError'),
      )
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="app-shell account-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label={t('common.sillageHome')}>
          <span className="brand__mark">S</span>
          <span className="brand__name">Sillage</span>
        </a>
        <nav aria-label={t('common.primaryNavigation')}>
          <a href="/#discover">{t('nav.discover')}</a>
          <a className="nav-designers" href="/designers">
            <DesignersIcon />
            {t('nav.designers')}
          </a>
          <a className="nav-favorite" href="/collection">
            <HeartIcon />
            {t('nav.collection')}
          </a>
          <a className="nav-stores" href="/trusted-stores">
            <StoreIcon />
            {t('nav.stores')}
          </a>
          <LanguageSwitcher />
          <AuthControls />
        </nav>
      </header>

      <main className="account-page__main">
        <section className="account-page__heading">
          <span className="section-kicker">{t('account.kicker')}</span>
          <h1>{t('account.title')}</h1>
          <p>{t('account.description')}</p>
        </section>

        {ready && !user && (
          <section className="account-page__gate">
            <h2>{t('account.loginTitle')}</h2>
            <button type="button" onClick={() => openAuth('login')}>{t('auth.login')}</button>
          </section>
        )}

        {user && (
          <div className="account-page__grid">
            <section className="account-card">
              <span className="section-kicker">{t('account.profileKicker')}</span>
              <h2>{t('account.publicProfile')}</h2>
              {!loaded && !profileError && <p>{t('account.loading')}</p>}
              <form onSubmit={submitProfile}>
                <label>
                  <span>{t('auth.email')}</span>
                  <input type="email" value={user.email} disabled />
                </label>
                <label>
                  <span>{t('account.username')}</span>
                  <input
                    type="text"
                    value={profile.username}
                    minLength={2}
                    maxLength={40}
                    placeholder={t('account.usernamePlaceholder')}
                    onChange={(event) => setProfile((current) => ({
                      ...current,
                      username: event.target.value,
                    }))}
                  />
                </label>
                <label>
                  <span>{t('account.country')}</span>
                  <input
                    type="text"
                    value={profile.country}
                    maxLength={100}
                    onChange={(event) => setProfile((current) => ({
                      ...current,
                      country: event.target.value,
                    }))}
                  />
                </label>
                <label>
                  <span>{t('account.city')}</span>
                  <input
                    type="text"
                    value={profile.city}
                    maxLength={100}
                    onChange={(event) => setProfile((current) => ({
                      ...current,
                      city: event.target.value,
                    }))}
                  />
                </label>
                {profileError && <p className="account-form__error" role="alert">{profileError}</p>}
                {profileMessage && <p className="account-form__success">{profileMessage}</p>}
                <div className="account-form__actions">
                  <button type="submit" disabled={!loaded || savingProfile}>
                    {savingProfile ? t('account.saving') : t('account.saveDetails')}
                  </button>
                  <button
                    type="button"
                    className="account-form__secondary"
                    disabled={savingProfile}
                    onClick={clearProfile}
                  >
                    {t('account.clearDetails')}
                  </button>
                </div>
              </form>
            </section>

            <section className="account-card">
              <span className="section-kicker">{t('account.security')}</span>
              <h2>{t('account.changePassword')}</h2>
              <form onSubmit={submitPassword}>
                <label>
                  <span>{t('account.currentPassword')}</span>
                  <input
                    type="password"
                    value={currentPassword}
                    autoComplete="current-password"
                    required
                    maxLength={72}
                    onChange={(event) => setCurrentPassword(event.target.value)}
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
                <p className="account-form__help">{t('auth.passwordRules')}</p>
                {passwordError && (
                  <p className="account-form__error" role="alert">{passwordError}</p>
                )}
                {passwordMessage && <p className="account-form__success">{passwordMessage}</p>}
                <button type="submit" disabled={savingPassword}>
                  {savingPassword ? t('account.updating') : t('account.updatePassword')}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
