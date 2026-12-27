import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  getFacets,
  getFragrance,
  getFragranceImages,
  getFragranceMedia,
  getFragrances,
} from './api'
import {
  CheckCircleIcon,
  ClockIcon,
  CloseIcon,
  DesignersIcon,
  HeartIcon,
  SearchIcon,
  StoreIcon,
} from './components/Icons'
import { AuthControls } from './components/AuthControls'
import { GeneratedBottleArtwork } from './components/GeneratedBottleArtwork'
import { MediaAttribution } from './components/MediaAttribution'
import { NotePyramid } from './components/NotePyramid'
import { PerformanceRatings } from './components/PerformanceRatings'
import { WhenToWear } from './components/WhenToWear'
import { AccountPage } from './components/AccountPage'
import { CommentsSection } from './components/CommentsSection'
import { CollectionSelector } from './components/CollectionSelector'
import { ForgotPasswordPage } from './components/ForgotPasswordPage'
import { TrustedStoresPage } from './components/TrustedStoresPage'
import {
  DesignerFragrancesPage,
  DesignersPage,
} from './components/DesignersPage'
import type {
  CollectionStatus,
  Fragrance,
  FragranceFacets,
  FragranceFilters,
  FragranceMedia,
  MediaAsset,
} from './types'
import { useFavorites } from './useFavorites'
import { AuthProvider } from './AuthContext'
import { useAuth } from './auth-context'
import { I18nProvider, pluralKey, useI18n } from './i18n'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import './App.css'

const emptyFilters: FragranceFilters = {
  query: '',
  manufacturers: [],
}

const tones = ['#b26845', '#506b5f', '#8b6a7c', '#9c793a', '#536c86', '#765b43']
const CARD_IMAGE_LIMIT = 20
const collectionStatuses: CollectionStatus[] = ['HAVE', 'HAD', 'WANT']

function toneFor(id: string) {
  const score = [...id].reduce((total, character) => total + character.charCodeAt(0), 0)
  return tones[score % tones.length]
}

function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </I18nProvider>
  )
}

function AppRoutes() {
  const detailMatch = window.location.pathname.match(/^\/fragrances\/([^/]+)\/?$/)
  if (detailMatch) {
    return <FragrancePage fragranceId={decodeURIComponent(detailMatch[1])} />
  }
  const designerMatch = window.location.pathname.match(/^\/designers\/([^/]+)\/?$/)
  if (designerMatch) {
    return <DesignerFragrancesPage designerName={decodeURIComponent(designerMatch[1])} />
  }
  if (/^\/designers\/?$/.test(window.location.pathname)) {
    return <DesignersPage />
  }
  if (/^\/collection\/?$/.test(window.location.pathname)) {
    return <CollectionPage />
  }
  if (/^\/account\/?$/.test(window.location.pathname)) {
    return <AccountPage />
  }
  if (/^\/forgot-password\/?$/.test(window.location.pathname)) {
    return <ForgotPasswordPage />
  }
  if (/^\/trusted-stores\/?$/.test(window.location.pathname)) {
    return <TrustedStoresPage />
  }
  return <CatalogApp />
}

function CatalogApp() {
  const { t } = useI18n()
  const [filters, setFilters] = useState<FragranceFilters>(emptyFilters)
  const [fragrances, setFragrances] = useState<Fragrance[]>([])
  const [facets, setFacets] = useState<FragranceFacets | null>(null)
  const [selected, setSelected] = useState<Fragrance | null>(null)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [searchFocused, setSearchFocused] = useState(false)
  const [cardImages, setCardImages] = useState<Record<string, MediaAsset>>({})
  const {
    favorites,
    statuses,
    setFragranceStatus,
    removeFragrance,
  } = useFavorites()

  useEffect(() => {
    const controller = new AbortController()
    getFacets(controller.signal)
      .then(setFacets)
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
        }
      })
    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    const controller = new AbortController()
    if (filters.query.trim().length === 1) {
      return () => controller.abort()
    }
    const timeout = window.setTimeout(() => {
      setLoading(true)
      setError('')
      getFragrances(filters, controller.signal)
        .then(setFragrances)
        .catch((requestError: Error) => {
          if (requestError.name !== 'AbortError') {
            setError(requestError.message)
          }
        })
        .finally(() => setLoading(false))
    }, 400)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [filters, reloadKey])

  useEffect(() => {
    const imageCandidates = fragrances.slice(0, CARD_IMAGE_LIMIT)
    if (imageCandidates.length === 0) return
    const controller = new AbortController()
    const timeout = window.setTimeout(() => {
      getFragranceImages(imageCandidates, controller.signal)
        .then((result) => {
          setCardImages(result.images)
        })
        .catch((requestError: Error) => {
          if (requestError.name !== 'AbortError') {
            console.error('Unable to load licensed fragrance thumbnails', requestError)
          }
        })
    }, 700)

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [fragrances])

  useEffect(() => {
    if (!selected) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKeyDown)
    document.body.classList.add('drawer-open')
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.classList.remove('drawer-open')
    }
  }, [selected])

  const visibleFragrances = useMemo(
    () =>
      favoritesOnly
        ? fragrances.filter((fragrance) => favorites.has(fragrance.id))
        : fragrances,
    [favorites, favoritesOnly, fragrances],
  )

  const activeFilterCount =
    (filters.query ? 1 : 0) + filters.manufacturers.length
  const searchSuggestions = filters.query.trim().length >= 2 ? fragrances.slice(0, 6) : []

  function updateQuery(value: string) {
    setFilters((current) => ({ ...current, query: value }))
  }

  function toggleManufacturer(manufacturer: string) {
    setFilters((current) => ({
      ...current,
      manufacturers: current.manufacturers.includes(manufacturer)
        ? current.manufacturers.filter((item) => item !== manufacturer)
        : [...current.manufacturers, manufacturer],
    }))
  }

  function clearFilters() {
    setFilters(emptyFilters)
    setFavoritesOnly(false)
  }

  return (
    <div className="app-shell">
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
            <HeartIcon filled={favorites.size > 0} />
            {t('nav.collection')}
            {favorites.size > 0 && <span>{favorites.size}</span>}
          </a>
          <a className="nav-stores" href="/trusted-stores">
            <StoreIcon />
            {t('nav.stores')}
          </a>
          <LanguageSwitcher />
          <AuthControls />
        </nav>
      </header>

      <main>
        <section className="hero-section">
          <div className="hero-section__eyebrow">{t('catalog.archiveKicker')}</div>
          <h1>{t('catalog.heroTitle')}</h1>
          <p>{t('catalog.heroText')}</p>
          <div
            className="hero-search-wrap"
            onBlur={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget)) {
                setSearchFocused(false)
              }
            }}
          >
            <div className="hero-search">
              <SearchIcon />
              <label className="sr-only" htmlFor="fragrance-search">
                {t('catalog.searchLabel')}
              </label>
              <input
                id="fragrance-search"
                type="search"
                placeholder={t('catalog.searchPlaceholder')}
                value={filters.query}
                aria-autocomplete="list"
                aria-controls="fragrance-suggestions"
                aria-expanded={searchFocused && Boolean(filters.query.trim())}
                onChange={(event) => updateQuery(event.target.value)}
                onFocus={() => setSearchFocused(true)}
              />
              <button
                className="hero-search__cancel"
                type="button"
                disabled={!filters.query}
                onClick={() => {
                  updateQuery('')
                  setSearchFocused(false)
                }}
              >
                {t('common.cancel')}
              </button>
            </div>
            {searchFocused && filters.query.trim() && (
              <div className="search-suggestions" id="fragrance-suggestions" role="listbox">
                {loading && <p>{t('catalog.searching')}</p>}
                {!loading && filters.query.trim().length === 1 && (
                  <p>{t('catalog.typeMore')}</p>
                )}
                {!loading && searchSuggestions.map((fragrance) => (
                  <a
                    href={`/fragrances/${encodeURIComponent(fragrance.id)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    role="option"
                    key={fragrance.id}
                  >
                    <span className="search-suggestions__monogram">
                      {fragrance.name.charAt(0)}
                    </span>
                    <span>
                      <strong>{fragrance.name}</strong>
                      <small>
                        {fragrance.manufacturer}
                        {fragrance.year !== null && ` / ${fragrance.year}`}
                      </small>
                    </span>
                    <i>{t('catalog.open')}</i>
                  </a>
                ))}
                {!loading && filters.query.trim().length >= 2 && searchSuggestions.length === 0 && (
                  <p>{t('catalog.noSearchMatches')}</p>
                )}
              </div>
            )}
          </div>
          <div className="hero-stats" aria-label={t('catalog.summary')}>
            <span><strong>{facets?.totalCount ?? '--'}</strong> {t('catalog.scents')}</span>
            <span><strong>{facets?.manufacturerCount ?? '--'}</strong> {t('catalog.houses')}</span>
            <span><strong>{facets?.noteCount ?? '--'}</strong> {t('catalog.notes')}</span>
          </div>
        </section>

        <section className="catalog" id="discover">
          <div className="catalog-heading">
            <div>
              <span className="section-kicker">{t('catalog.browseKicker')}</span>
              <h2>{t('catalog.popular')}</h2>
            </div>
            <p>
              {t(pluralKey(
                visibleFragrances.length,
                'catalog.result.one',
                'catalog.result.other',
              ), { count: visibleFragrances.length })}
            </p>
          </div>

          <div className="catalog-layout">
            <aside className="filters" aria-label={t('catalog.filters')}>
              <div className="filters__heading">
                <h3>{t('catalog.refine')}</h3>
                {(activeFilterCount > 0 || favoritesOnly) && (
                  <button type="button" onClick={clearFilters}>{t('catalog.clearAll')}</button>
                )}
              </div>

              <fieldset className="brand-filter">
                <legend>{t('catalog.brand')}</legend>
                <details>
                  <summary>
                    {filters.manufacturers.length > 0
                      ? t('catalog.selected', { count: filters.manufacturers.length })
                      : t('catalog.selectBrands')}
                  </summary>
                  <div className="brand-filter__options">
                    {(facets?.manufacturers ?? []).map((manufacturer) => (
                      <label key={manufacturer}>
                        <input
                          type="checkbox"
                          checked={filters.manufacturers.includes(manufacturer)}
                          onChange={() => toggleManufacturer(manufacturer)}
                        />
                        <span>{manufacturer}</span>
                      </label>
                    ))}
                  </div>
                </details>
              </fieldset>

              <label className="favorite-filter">
                <input
                  type="checkbox"
                  checked={favoritesOnly}
                  onChange={(event) => setFavoritesOnly(event.target.checked)}
                />
                <span><HeartIcon filled={favoritesOnly} /> {t('catalog.collectionOnly')}</span>
              </label>
            </aside>

            <div className="results">
              {error && (
                <div className="status-card status-card--error">
                  <h3>{t('catalog.unavailableTitle')}</h3>
                  <p>{error}</p>
                  <button type="button" onClick={() => setReloadKey((key) => key + 1)}>
                    {t('catalog.tryAgain')}
                  </button>
                </div>
              )}

              {!error && loading && (
                <div className="fragrance-grid" aria-label={t('catalog.loading')}>
                  {[0, 1, 2, 3, 4, 5].map((item) => (
                    <div className="fragrance-card fragrance-card--loading" key={item} />
                  ))}
                </div>
              )}

              {!error && !loading && visibleFragrances.length === 0 && (
                <div className="status-card">
                  <span className="status-card__mark">S</span>
                  <h3>{t('catalog.noMatches')}</h3>
                  <p>{t('catalog.noMatchesText')}</p>
                  <button type="button" onClick={clearFilters}>{t('catalog.resetFilters')}</button>
                </div>
              )}

              {!error && !loading && visibleFragrances.length > 0 && (
                <div className="fragrance-grid">
                  {visibleFragrances.map((fragrance) => {
                    const collectionStatus = statuses.get(fragrance.id)
                    return (
                      <article
                        className="fragrance-card"
                        key={fragrance.id}
                        style={{ '--tone': toneFor(fragrance.id) } as CSSProperties}
                      >
                        <button
                          className="fragrance-card__image-button"
                          type="button"
                          aria-label={t('catalog.viewDetails', { name: fragrance.name })}
                          onClick={() => setSelected(fragrance)}
                        >
                          {cardImages[fragrance.id]
                            ? (
                              <figure className="fragrance-card__photo">
                                <img
                                  src={cardImages[fragrance.id].imageUrl}
                                  alt={cardImages[fragrance.id].alt}
                                  loading="lazy"
                                />
                                <MediaAttribution asset={cardImages[fragrance.id]} />
                              </figure>
                            )
                            : <FragranceFallbackImage fragrance={fragrance} />}
                        </button>
                        <CollectionSelector
                          fragranceName={fragrance.name}
                          status={collectionStatus}
                          placement="card"
                          onChange={(status) => status
                            ? setFragranceStatus(fragrance.id, status)
                            : removeFragrance(fragrance.id)}
                        />
                        <button
                          className="fragrance-card__main"
                          type="button"
                          onClick={() => setSelected(fragrance)}
                        >
                          <span className="fragrance-card__house">{fragrance.manufacturer}</span>
                          <h3>{fragrance.name}</h3>
                          <span className="fragrance-card__meta">
                            {fragrance.year !== null && `${fragrance.year} / `}
                            {fragrance.family}
                          </span>
                          <span className="fragrance-card__notes">
                            {fragrance.pyramid.top.slice(0, 2).join(' / ')}
                          </span>
                        </button>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer>
        <a className="brand brand--footer" href="#">
          <span className="brand__mark">S</span>
          <span className="brand__name">Sillage</span>
        </a>
        <p>{t('catalog.footerText')}</p>
        <a
          className="data-credit"
          href="https://10ml.com/perfume-api"
          target="_blank"
          rel="noopener noreferrer"
        >
          {t('common.dataCredit')}
        </a>
      </footer>

      {selected && (
        <FragranceDrawer
          fragrance={selected}
          status={statuses.get(selected.id)}
          onClose={() => setSelected(null)}
          onStatusChange={(status) => status
            ? setFragranceStatus(selected.id, status)
            : removeFragrance(selected.id)}
        />
      )}
    </div>
  )
}

type CollectionLoadState = {
  key: string
  fragrances: Fragrance[]
  failedCount: number
}

function CollectionPage() {
  const { t } = useI18n()
  const { user, ready: authReady, openAuth } = useAuth()
  const {
    favorites,
    loading: favoritesLoading,
    statuses,
    setFragranceStatus,
    removeFragrance,
  } = useFavorites()
  const favoriteIds = useMemo(() => [...favorites].sort(), [favorites])
  const favoriteKey = favoriteIds.join('|')
  const [loadState, setLoadState] = useState<CollectionLoadState>({
    key: '',
    fragrances: [],
    failedCount: 0,
  })

  useEffect(() => {
    document.title = t('collection.pageTitle')
  }, [t])

  useEffect(() => {
    if (!favoriteKey) return
    const controller = new AbortController()
    Promise.allSettled(
      favoriteIds.map((id) => getFragrance(id, controller.signal)),
    ).then((results) => {
      if (controller.signal.aborted) return
      const fragrances = results.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : [],
      )
      setLoadState({
        key: favoriteKey,
        fragrances,
        failedCount: results.length - fragrances.length,
      })
    })
    return () => controller.abort()
  }, [favoriteIds, favoriteKey])

  const loading =
    favoritesLoading || (favoriteKey !== '' && loadState.key !== favoriteKey)
  const fragrances = loadState.fragrances.filter((fragrance) =>
    favorites.has(fragrance.id),
  )

  return (
    <div className="app-shell collection-page">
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
          <a className="nav-favorite nav-favorite--active" href="/collection" aria-current="page">
            <HeartIcon filled />
            {t('nav.collection')}
            {favorites.size > 0 && <span>{favorites.size}</span>}
          </a>
          <a className="nav-stores" href="/trusted-stores">
            <StoreIcon />
            {t('nav.stores')}
          </a>
          <LanguageSwitcher />
          <AuthControls />
        </nav>
      </header>

      <main className="collection-page__main">
        <section className="collection-page__heading">
          <span className="section-kicker">{t('collection.kicker')}</span>
          <h1>{t('collection.title')}</h1>
          <p>{t('collection.description')}</p>
        </section>

        {authReady && !user && (
          <section className="collection-empty">
            <span className="status-card__mark">S</span>
            <h2>{t('collection.loginTitle')}</h2>
            <p>{t('collection.loginText')}</p>
            <button type="button" onClick={() => openAuth('login')}>
              {t('auth.login')}
            </button>
          </section>
        )}

        {user && !favoritesLoading && favoriteKey === '' && (
          <section className="collection-empty">
            <span className="status-card__mark">S</span>
            <h2>{t('collection.emptyTitle')}</h2>
            <p>{t('collection.emptyText')}</p>
            <a href="/#discover">{t('collection.discover')}</a>
          </section>
        )}

        {user && loading && (
          <div className="collection-loading" aria-label={t('collection.loading')}>
            {[0, 1, 2].map((item) => <span key={item} />)}
          </div>
        )}

        {user && !loading && favoriteKey !== '' && (
          <>
            {loadState.failedCount > 0 && (
              <p className="collection-warning">
                {t(pluralKey(
                  loadState.failedCount,
                  'collection.loadWarning.one',
                  'collection.loadWarning.other',
                ), { count: loadState.failedCount })}
              </p>
            )}
            <div className="collection-shelves">
              {collectionStatuses.map((statusOption) => {
                const label = t(
                  statusOption === 'HAVE'
                    ? 'collection.have'
                    : statusOption === 'HAD'
                      ? 'collection.had'
                      : 'collection.want',
                )
                const shelfFragrances = fragrances.filter(
                  (fragrance) => statuses.get(fragrance.id) === statusOption,
                )
                return (
                  <section
                    className={`collection-shelf collection-shelf--${statusOption.toLowerCase()}`}
                    aria-labelledby={`collection-${statusOption.toLowerCase()}`}
                    key={statusOption}
                  >
                    <header className="collection-shelf__heading">
                      <span>
                        {statusOption === 'HAVE' && <CheckCircleIcon filled />}
                        {statusOption === 'HAD' && <ClockIcon filled />}
                        {statusOption === 'WANT' && <HeartIcon filled />}
                      </span>
                      <div>
                        <h2 id={`collection-${statusOption.toLowerCase()}`}>
                          {label}
                        </h2>
                        <p>
                          {t(pluralKey(
                            shelfFragrances.length,
                            'collection.fragrance.one',
                            'collection.fragrance.other',
                          ), { count: shelfFragrances.length })}
                        </p>
                      </div>
                    </header>

                    {shelfFragrances.length === 0
                      ? (
                        <div className="collection-shelf__empty">
                          {t('collection.emptyShelf')}
                        </div>
                      )
                      : (
                        <div className="collection-shelf-grid">
                          {shelfFragrances.map((fragrance) => (
                            <article
                              className="collection-bottle"
                              style={{ '--tone': toneFor(fragrance.id) } as CSSProperties}
                              key={fragrance.id}
                            >
                              <a
                                className="collection-bottle__image-link"
                                href={`/fragrances/${encodeURIComponent(fragrance.id)}`}
                              >
                                <GeneratedBottleArtwork
                                  fragrance={fragrance}
                                  size="shelf"
                                  caption={false}
                                  scene={false}
                                />
                              </a>
                              <CollectionSelector
                                fragranceName={fragrance.name}
                                status={statuses.get(fragrance.id)}
                                placement="shelf"
                                onChange={(status) => status
                                  ? setFragranceStatus(fragrance.id, status)
                                  : removeFragrance(fragrance.id)}
                              />
                              <a
                                className="collection-bottle__details-link"
                                href={`/fragrances/${encodeURIComponent(fragrance.id)}`}
                              >
                                <span>{fragrance.manufacturer}</span>
                                <h3>{fragrance.name}</h3>
                              </a>
                            </article>
                          ))}
                        </div>
                      )}
                  </section>
                )
              })}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

function FragranceFallbackImage({
  fragrance,
  large = false,
}: {
  fragrance: Fragrance
  large?: boolean
}) {
  return <GeneratedBottleArtwork fragrance={fragrance} size={large ? 'large' : 'card'} />
}

type DrawerProps = {
  fragrance: Fragrance
  status?: CollectionStatus
  onClose: () => void
  onStatusChange: (status: CollectionStatus | null) => void | Promise<void>
}

function FragranceDrawer({
  fragrance,
  status,
  onClose,
  onStatusChange,
}: DrawerProps) {
  const { language, t } = useI18n()
  const [media, setMedia] = useState<FragranceMedia | null>(null)
  const description = language === 'en'
    ? fragrance.description
    : t(
      fragrance.year === null
        ? 'detail.descriptionWithoutYear'
        : 'detail.descriptionWithYear',
      {
        name: fragrance.name,
        manufacturer: fragrance.manufacturer,
        year: fragrance.year ?? '',
      },
    )

  useEffect(() => {
    const controller = new AbortController()
    getFragranceMedia(fragrance, controller.signal)
      .then(setMedia)
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') {
          console.error('Unable to load licensed fragrance media', requestError)
        }
      })
    return () => controller.abort()
  }, [fragrance])

  return (
    <div className="drawer-backdrop" onMouseDown={onClose}>
      <section
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="fragrance-title"
        onMouseDown={(event) => event.stopPropagation()}
        style={{ '--tone': toneFor(fragrance.id) } as CSSProperties}
      >
        <button className="drawer__close" type="button" onClick={onClose} aria-label={t('detail.close')}>
          <CloseIcon />
        </button>
        <div className="drawer__visual">
          <GeneratedBottleArtwork fragrance={fragrance} size="display" caption={false} />
          <CollectionSelector
            fragranceName={fragrance.name}
            status={status}
            onChange={onStatusChange}
          />
          <span>{fragrance.family}</span>
        </div>
        <div className="drawer__content">
          <span className="drawer__house">{fragrance.manufacturer}</span>
          <h2 id="fragrance-title">{fragrance.name}</h2>
          <div className="drawer__meta">
            {fragrance.year !== null && (
              <span><small>{t('detail.released')}</small>{fragrance.year}</span>
            )}
            <span><small>{t('detail.concentration')}</small>{fragrance.concentration}</span>
          </div>
          <p className="drawer__description">{description}</p>
          <WhenToWear fragranceId={fragrance.id} />
          <PerformanceRatings fragranceId={fragrance.id} />
          <div className="drawer__pyramid">
            <span className="section-kicker">{t('detail.composition')}</span>
            <h3>{t('detail.notePyramid')}</h3>
            <NotePyramid
              pyramid={fragrance.pyramid}
              noteImages={media?.noteImages}
            />
          </div>
        </div>
      </section>
    </div>
  )
}

function FragrancePage({ fragranceId }: { fragranceId: string }) {
  const { language, t } = useI18n()
  const [fragrance, setFragrance] = useState<Fragrance | null>(null)
  const [media, setMedia] = useState<FragranceMedia | null>(null)
  const [error, setError] = useState('')
  const { statuses, setFragranceStatus, removeFragrance } = useFavorites()
  const description = fragrance && language !== 'en'
    ? t(
      fragrance.year === null
        ? 'detail.descriptionWithoutYear'
        : 'detail.descriptionWithYear',
      {
        name: fragrance.name,
        manufacturer: fragrance.manufacturer,
        year: fragrance.year ?? '',
      },
    )
    : fragrance?.description

  useEffect(() => {
    const controller = new AbortController()
    getFragrance(fragranceId, controller.signal)
      .then((result) => {
        setFragrance(result)
        document.title = `${result.name} by ${result.manufacturer} | Sillage`
        getFragranceMedia(result, controller.signal)
          .then(setMedia)
          .catch((requestError: Error) => {
            if (requestError.name !== 'AbortError') {
              console.error('Unable to load licensed fragrance media', requestError)
            }
          })
      })
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') {
          setError(requestError.message)
        }
      })
    return () => controller.abort()
  }, [fragranceId])

  return (
    <div className="app-shell detail-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label={t('common.sillageHome')}>
          <span className="brand__mark">S</span>
          <span className="brand__name">Sillage</span>
        </a>
        <div className="detail-page__actions">
          <a className="detail-page__back" href="/">{t('detail.back')}</a>
          <LanguageSwitcher />
          <AuthControls />
        </div>
      </header>

      {error && (
        <main className="detail-page__status">
          <div className="status-card status-card--error">
            <h1>{t('detail.notFound')}</h1>
            <p>{error}</p>
            <a href="/">{t('detail.return')}</a>
          </div>
        </main>
      )}

      {!error && !fragrance && (
        <main className="detail-page__status">
          <div className="fragrance-card fragrance-card--loading" />
        </main>
      )}

      {fragrance && (
        <>
          <main
            className="detail-page__main"
            style={{ '--tone': toneFor(fragrance.id) } as CSSProperties}
          >
            <section className="detail-page__visual">
            {media?.fragranceImage
              ? (
                <figure className="detail-page__photo">
                  <img
                    src={media.fragranceImage.imageUrl}
                    alt={media.fragranceImage.alt}
                  />
                  <MediaAttribution asset={media.fragranceImage} />
                </figure>
              )
              : <FragranceFallbackImage fragrance={fragrance} large />}
            <CollectionSelector
              fragranceName={fragrance.name}
              status={statuses.get(fragrance.id)}
              onChange={(status) => status
                ? setFragranceStatus(fragrance.id, status)
                : removeFragrance(fragrance.id)}
            />
            <span>{fragrance.family}</span>
            </section>
            <article className="detail-page__content">
            <span className="drawer__house">{fragrance.manufacturer}</span>
            <h1>{fragrance.name}</h1>
            <div className="drawer__meta">
              {fragrance.year !== null && (
                <span><small>{t('detail.released')}</small>{fragrance.year}</span>
              )}
              <span><small>{t('detail.concentration')}</small>{fragrance.concentration}</span>
            </div>
            <p className="drawer__description">{description}</p>
            <WhenToWear fragranceId={fragrance.id} />
            <PerformanceRatings fragranceId={fragrance.id} />
            <div className="drawer__pyramid">
              <span className="section-kicker">{t('detail.composition')}</span>
              <h2>{t('detail.notePyramid')}</h2>
              <NotePyramid
                pyramid={fragrance.pyramid}
                noteImages={media?.noteImages}
              />
            </div>
            <a
              className="detail-page__credit data-credit"
              href="https://10ml.com/perfume-api"
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('common.dataCredit')}
            </a>
            </article>
          </main>
          <CommentsSection fragranceId={fragrance.id} />
        </>
      )}
    </div>
  )
}

export default App
