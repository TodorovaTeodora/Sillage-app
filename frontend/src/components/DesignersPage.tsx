import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getFacets, getFragranceImages, getFragrances } from '../api'
import { pluralKey, useI18n } from '../i18n'
import type { Designer, Fragrance, MediaAsset } from '../types'
import { AuthControls } from './AuthControls'
import { GeneratedBottleArtwork } from './GeneratedBottleArtwork'
import {
  DesignersIcon,
  HeartIcon,
  SearchIcon,
  StoreIcon,
} from './Icons'
import { MediaAttribution } from './MediaAttribution'
import { LanguageSwitcher } from './LanguageSwitcher'

const tones = ['#b26845', '#506b5f', '#8b6a7c', '#9c793a', '#536c86', '#765b43']
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

function toneFor(value: string) {
  const score = [...value].reduce((total, character) => total + character.charCodeAt(0), 0)
  return tones[score % tones.length]
}

function designerInitials(name: string) {
  return name
    .split(/[\s&-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

function designerUrl(name: string) {
  return `/designers/${encodeURIComponent(name)}`
}

function DesignersHeader() {
  const { t } = useI18n()
  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label={t('common.sillageHome')}>
        <span className="brand__mark">S</span>
        <span className="brand__name">Sillage</span>
      </a>
      <nav aria-label={t('common.primaryNavigation')}>
        <a href="/#discover">{t('nav.discover')}</a>
        <a
          className="nav-designers nav-designers--active"
          href="/designers"
          aria-current="page"
        >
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
  )
}

function DesignersFooter() {
  const { t } = useI18n()
  return (
    <footer>
      <a className="brand brand--footer" href="/">
        <span className="brand__mark">S</span>
        <span className="brand__name">Sillage</span>
      </a>
      <p>{t('designers.footer')}</p>
      <a
        className="data-credit"
        href="https://10ml.com/perfume-api"
        target="_blank"
        rel="noopener noreferrer"
      >
        {t('common.dataCredit')}
      </a>
    </footer>
  )
}

export function DesignersPage() {
  const { language, t } = useI18n()
  const [designers, setDesigners] = useState<Designer[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = t('designers.pageTitle')
    const controller = new AbortController()
    getFacets(controller.signal)
      .then((facets) => setDesigners(facets.designers))
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [t])

  const filteredDesigners = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return designers
    return designers.filter((designer) =>
      designer.name.toLowerCase().includes(normalizedQuery) ||
      designer.country?.toLowerCase().includes(normalizedQuery) ||
      designer.knownFor.some((fragrance) =>
        fragrance.toLowerCase().includes(normalizedQuery),
      ),
    )
  }, [designers, query])

  const popularDesigners = useMemo(
    () => [...filteredDesigners]
      .sort((left, right) =>
        right.perfumeCount - left.perfumeCount ||
        left.name.localeCompare(right.name, language))
      .slice(0, 12),
    [filteredDesigners, language],
  )

  const designerGroups = useMemo(() => {
    const groups = new Map<string, Designer[]>()
    filteredDesigners
      .slice()
      .sort((left, right) => left.name.localeCompare(right.name, language))
      .forEach((designer) => {
        const firstCharacter = designer.name.charAt(0).toUpperCase()
        const letter = alphabet.includes(firstCharacter) ? firstCharacter : '#'
        groups.set(letter, [...(groups.get(letter) ?? []), designer])
      })
    return groups
  }, [filteredDesigners, language])

  return (
    <div className="app-shell designers-page">
      <DesignersHeader />
      <main className="designers-page__main">
        <section className="designers-page__heading">
          <span className="section-kicker">{t('designers.kicker')}</span>
          <h1>{t('designers.title')}</h1>
          <p>{t('designers.description')}</p>
        </section>

        <div className="designer-search">
          <SearchIcon />
          <label className="sr-only" htmlFor="designer-search">
            {t('designers.searchLabel')}
          </label>
          <input
            id="designer-search"
            type="search"
            value={query}
            placeholder={t('designers.searchPlaceholder')}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {error && (
          <section className="designer-status" role="alert">
            <h2>{t('designers.unavailable')}</h2>
            <p>{error}</p>
          </section>
        )}

        {!error && loading && (
          <div className="designer-card-grid" aria-label={t('designers.loading')}>
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <span className="designer-card designer-card--loading" key={item} />
            ))}
          </div>
        )}

        {!error && !loading && filteredDesigners.length === 0 && (
          <section className="designer-status">
            <h2>{t('designers.noMatches')}</h2>
            <p>{t('designers.noMatchesText')}</p>
            <button type="button" onClick={() => setQuery('')}>{t('designers.clearSearch')}</button>
          </section>
        )}

        {!error && !loading && filteredDesigners.length > 0 && (
          <>
            <section className="popular-designers" aria-labelledby="popular-designers-title">
              <div className="designer-section-heading">
                <div>
                  <span className="section-kicker">{t('designers.browseKicker')}</span>
                  <h2 id="popular-designers-title">
                    {query ? t('designers.matching') : t('designers.popular')}
                  </h2>
                </div>
                <p>
                  {t(pluralKey(
                    filteredDesigners.length,
                    'designers.count.one',
                    'designers.count.other',
                  ), { count: filteredDesigners.length })}
                </p>
              </div>
              <div className="designer-card-grid">
                {popularDesigners.map((designer) => (
                  <a
                    className="designer-card"
                    href={designerUrl(designer.name)}
                    key={designer.id || designer.name}
                  >
                    <span
                      className="designer-card__mark"
                      style={{ '--tone': toneFor(designer.name) } as CSSProperties}
                      aria-hidden="true"
                    >
                      {designerInitials(designer.name)}
                    </span>
                    <span className="designer-card__content">
                      <strong>{designer.name}</strong>
                      <small>
                        {designer.country ?? t('designers.international')}
                        {designer.founded
                          ? ` / ${t('designers.established', { year: designer.founded })}`
                          : ''}
                      </small>
                    </span>
                    <span className="designer-card__count">
                      {designer.perfumeCount}
                      <small>
                        {t(pluralKey(
                          designer.perfumeCount,
                          'designers.perfume.one',
                          'designers.perfume.other',
                        ))}
                      </small>
                    </span>
                  </a>
                ))}
              </div>
            </section>

            <section className="designer-directory" aria-labelledby="designer-directory-title">
              <div className="designer-section-heading">
                <div>
                  <span className="section-kicker">{t('designers.directoryKicker')}</span>
                  <h2 id="designer-directory-title">{t('designers.all')}</h2>
                </div>
              </div>
              <nav className="designer-alphabet" aria-label={t('designers.alphabet')}>
                {alphabet.map((letter) => (
                  designerGroups.has(letter)
                    ? <a href={`#designers-${letter}`} key={letter}>{letter}</a>
                    : <span aria-disabled="true" key={letter}>{letter}</span>
                ))}
              </nav>
              <div className="designer-groups">
                {[...designerGroups.entries()].map(([letter, letterDesigners]) => (
                  <section
                    className="designer-group"
                    id={`designers-${letter}`}
                    aria-labelledby={`designers-${letter}-title`}
                    key={letter}
                  >
                    <h3 id={`designers-${letter}-title`}>{letter}</h3>
                    <div>
                      {letterDesigners.map((designer) => (
                        <a
                          href={designerUrl(designer.name)}
                          key={designer.id || designer.name}
                        >
                          <span>{designer.name}</span>
                          <small>{designer.perfumeCount}</small>
                        </a>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
      <DesignersFooter />
    </div>
  )
}

export function DesignerFragrancesPage({ designerName }: { designerName: string }) {
  const { t } = useI18n()
  const [designer, setDesigner] = useState<Designer | null>(null)
  const [fragrances, setFragrances] = useState<Fragrance[]>([])
  const [images, setImages] = useState<Record<string, MediaAsset>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = `${t('designers.perfumesBy', { name: designerName })} | Sillage`
    const controller = new AbortController()

    Promise.all([
      getFragrances({ query: '', manufacturers: [designerName] }, controller.signal),
      getFacets(controller.signal),
    ])
      .then(([results, facets]) => {
        setFragrances(results)
        setDesigner(
          facets.designers.find((item) =>
            item.name.localeCompare(designerName, undefined, { sensitivity: 'base' }) === 0,
          ) ?? null,
        )
        if (results.length > 0) {
          getFragranceImages(results.slice(0, 20), controller.signal)
            .then((response) => setImages(response.images))
            .catch((requestError: Error) => {
              if (requestError.name !== 'AbortError') {
                console.error('Unable to load licensed fragrance thumbnails', requestError)
              }
            })
        }
      })
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => setLoading(false))

    return () => controller.abort()
  }, [designerName, t])

  return (
    <div className="app-shell designer-fragrances-page">
      <DesignersHeader />
      <main className="designer-fragrances__main">
        <a className="designer-fragrances__back" href="/designers">
          {t('designers.back')}
        </a>
        <section className="designer-fragrances__heading">
          <span
            className="designer-fragrances__mark"
            style={{ '--tone': toneFor(designerName) } as CSSProperties}
            aria-hidden="true"
          >
            {designerInitials(designerName)}
          </span>
          <div>
            <span className="section-kicker">{t('designers.house')}</span>
            <h1>{designerName}</h1>
            <p>
              {designer?.country ?? t('designers.international')}
              {designer?.founded
                ? ` / ${t('designers.founded', { year: designer.founded })}`
                : ''}
              {designer?.type ? ` / ${designer.type.replaceAll('-', ' ')}` : ''}
            </p>
          </div>
        </section>

        {error && (
          <section className="designer-status" role="alert">
            <h2>{t('designers.listUnavailable')}</h2>
            <p>{error}</p>
          </section>
        )}

        {!error && loading && (
          <div
            className="designer-fragrance-grid"
            aria-label={t('designers.loadingBrand', { name: designerName })}
          >
            {[0, 1, 2, 3].map((item) => (
              <span className="designer-fragrance-card designer-card--loading" key={item} />
            ))}
          </div>
        )}

        {!error && !loading && fragrances.length === 0 && (
          <section className="designer-status">
            <h2>{t('designers.noneForBrand')}</h2>
            <p>{t('designers.noneForBrandText')}</p>
            <a href="/designers">{t('designers.browseAll')}</a>
          </section>
        )}

        {!error && !loading && fragrances.length > 0 && (
          <section aria-labelledby="designer-perfumes-title">
            <div className="designer-section-heading">
              <div>
                <span className="section-kicker">{t('designers.collectionKicker')}</span>
                <h2 id="designer-perfumes-title">
                  {t('designers.perfumesBy', { name: designerName })}
                </h2>
              </div>
              <p>
                {fragrances.length}{' '}
                {t(pluralKey(
                  fragrances.length,
                  'designers.perfume.one',
                  'designers.perfume.other',
                ))}
              </p>
            </div>
            <div className="designer-fragrance-grid">
              {fragrances.map((fragrance) => (
                <article
                  className="designer-fragrance-card"
                  style={{ '--tone': toneFor(fragrance.id) } as CSSProperties}
                  key={fragrance.id}
                >
                  <a
                    className="designer-fragrance-card__image"
                    href={`/fragrances/${encodeURIComponent(fragrance.id)}`}
                    aria-label={t('designers.openFragrance', { name: fragrance.name })}
                  >
                    {images[fragrance.id]
                      ? (
                        <figure>
                          <img
                            src={images[fragrance.id].imageUrl}
                            alt={images[fragrance.id].alt}
                            loading="lazy"
                          />
                          <MediaAttribution asset={images[fragrance.id]} />
                        </figure>
                      )
                      : (
                        <GeneratedBottleArtwork
                          fragrance={fragrance}
                          size="card"
                          caption={false}
                        />
                      )}
                  </a>
                  <a
                    className="designer-fragrance-card__details"
                    href={`/fragrances/${encodeURIComponent(fragrance.id)}`}
                  >
                    <span>{fragrance.year ?? t('designers.yearUnknown')}</span>
                    <h3>{fragrance.name}</h3>
                    <p>{fragrance.family}</p>
                  </a>
                </article>
              ))}
            </div>
          </section>
        )}
      </main>
      <DesignersFooter />
    </div>
  )
}
