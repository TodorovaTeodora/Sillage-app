import { useEffect, useMemo, useState } from 'react'
import { pluralKey, useI18n } from '../i18n'
import { AuthControls } from './AuthControls'
import {
  ArrowUpRightIcon,
  DesignersIcon,
  HeartIcon,
  SearchIcon,
  ShieldCheckIcon,
  StoreIcon,
} from './Icons'
import { LanguageSwitcher } from './LanguageSwitcher'

type StoreGroup = 'bulgarian' | 'foreign'

type TrustedStore = {
  name: string
  domain: string
  url: string
}

const bulgarianStores: TrustedStore[] = [
  { name: 'Parfuim.bg', domain: 'parfuim.bg', url: 'https://parfuim.bg' },
  { name: 'Delirium Exclusive', domain: 'deliriumexclusive.com', url: 'https://deliriumexclusive.com' },
  { name: 'Aromatix.bg', domain: 'aromatix.bg', url: 'https://aromatix.bg' },
  { name: 'Douglas Bulgaria', domain: 'douglas.bg', url: 'https://douglas.bg' },
  { name: 'Notino Bulgaria', domain: 'notino.bg', url: 'https://notino.bg' },
  { name: 'Ionelli', domain: 'ionelli.bg', url: 'https://ionelli.bg' },
  { name: 'Ivis', domain: 'ivis.bg', url: 'https://ivis.bg' },
  { name: 'Parfimo', domain: 'parfimo.bg', url: 'https://parfimo.bg' },
  { name: 'Pretty Shop', domain: 'prettyshop.bg', url: 'https://prettyshop.bg' },
  { name: 'Parfumi Shop', domain: 'parfumi-shop.net', url: 'https://parfumi-shop.net' },
  { name: 'KOKU', domain: 'koku.bg', url: 'https://koku.bg' },
  { name: 'Perfume BG', domain: 'perfume-bg.eu', url: 'https://perfume-bg.eu' },
  { name: 'Starcorp', domain: 'starcorp.bg', url: 'https://starcorp.bg' },
  { name: 'Fragrances.bg', domain: 'fragrances.bg', url: 'https://fragrances.bg' },
]

const foreignStores: TrustedStore[] = [
  { name: 'Agoratopia', domain: 'agoratopia.com', url: 'https://agoratopia.com' },
  { name: 'Beautinow', domain: 'beautinow.com', url: 'https://beautinow.com' },
  { name: 'Cult Beauty', domain: 'cultbeauty.com', url: 'https://cultbeauty.com' },
  { name: 'Harrods', domain: 'harrods.com', url: 'https://harrods.com' },
  { name: 'Nose Paris', domain: 'noseparis.com', url: 'https://noseparis.com' },
  { name: 'Huda Beauty', domain: 'hudabeauty.com', url: 'https://hudabeauty.com' },
  { name: 'News Parfums', domain: 'news-parfums.com', url: 'https://news-parfums.com' },
  { name: 'Perfume Trader', domain: 'perfumetrader.de', url: 'https://perfumetrader.de' },
  { name: 'Parfum Zentrum', domain: 'parfum-zentrum.de', url: 'https://parfum-zentrum.de' },
  { name: 'Niche Beauty', domain: 'niche-beauty.com', url: 'https://niche-beauty.com' },
]

const featuredStore = bulgarianStores.find(
  (store) => store.domain === 'deliriumexclusive.com',
)!

function storeInitials(name: string) {
  const words = name
    .replace(/\.[a-z]+$/i, '')
    .split(/[\s-]+/)
    .filter(Boolean)

  return words
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase()
}

function StoreCard({
  store,
  group,
  featured = false,
}: {
  store: TrustedStore
  group: StoreGroup
  featured?: boolean
}) {
  const { t } = useI18n()
  return (
    <a
      className={`store-card${featured ? ' store-card--featured' : ''}`}
      href={store.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('stores.visit', { name: store.name, domain: store.domain })}
    >
      <span className="store-card__mark" aria-hidden="true">
        {storeInitials(store.name)}
      </span>
      <span className="store-card__content">
        <strong>{store.name}</strong>
        <small>{store.domain}</small>
        <span className="store-card__details">
          <span className="trusted-badge">
            <ShieldCheckIcon />
            {t('stores.trusted')}
          </span>
          <span>
            {group === 'bulgarian'
              ? t('stores.bulgarianStore')
              : t('stores.foreignStore')}
          </span>
        </span>
      </span>
      <span className="store-card__arrow">
        <ArrowUpRightIcon />
      </span>
    </a>
  )
}

export function TrustedStoresPage() {
  const { t } = useI18n()
  const [group, setGroup] = useState<StoreGroup>('bulgarian')
  const [query, setQuery] = useState('')

  useEffect(() => {
    document.title = t('stores.pageTitle')
  }, [t])

  const stores = group === 'bulgarian' ? bulgarianStores : foreignStores
  const filteredStores = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    if (!normalizedQuery) return stores

    return stores.filter((store) =>
      store.name.toLowerCase().includes(normalizedQuery) ||
      store.domain.toLowerCase().includes(normalizedQuery),
    )
  }, [query, stores])

  const featuredVisible =
    group === 'bulgarian' && filteredStores.includes(featuredStore)
  const groupTitle =
    group === 'bulgarian' ? t('stores.bulgarian') : t('stores.foreign')

  return (
    <div className="app-shell trusted-stores-page">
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
          <a
            className="nav-stores nav-stores--active"
            href="/trusted-stores"
            aria-current="page"
          >
            <StoreIcon />
            {t('nav.stores')}
          </a>
          <LanguageSwitcher />
          <AuthControls />
        </nav>
      </header>

      <main className="trusted-stores__main">
        <section className="trusted-stores__heading">
          <span className="section-kicker">{t('stores.kicker')}</span>
          <h1>{t('stores.title')}</h1>
          <p>{t('stores.description')}</p>
        </section>

        <div className="store-search">
          <SearchIcon />
          <label className="sr-only" htmlFor="store-search">
            {t('stores.searchLabel')}
          </label>
          <input
            id="store-search"
            type="search"
            value={query}
            placeholder={t('stores.searchPlaceholder')}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <p className="trusted-stores__notice">
          {t('stores.notice')}
        </p>

        <div className="store-tabs" role="tablist" aria-label={t('stores.location')}>
          <button
            type="button"
            role="tab"
            aria-selected={group === 'bulgarian'}
            onClick={() => setGroup('bulgarian')}
          >
            {t('stores.bulgarian')} ({bulgarianStores.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={group === 'foreign'}
            onClick={() => setGroup('foreign')}
          >
            {t('stores.foreign')} ({foreignStores.length})
          </button>
        </div>

        <p className="trusted-stores__count" aria-live="polite">
          {t(pluralKey(
            filteredStores.length,
            'stores.count.one',
            'stores.count.other',
          ), { count: filteredStores.length })}
        </p>

        {featuredVisible && (
          <section className="partner-store" aria-labelledby="partner-store-title">
            <h2 id="partner-store-title">{t('stores.featured')}</h2>
            <StoreCard store={featuredStore} group="bulgarian" featured />
          </section>
        )}

        <section className="store-directory" aria-labelledby="store-directory-title">
          <h2 id="store-directory-title">
            {groupTitle} <span>({filteredStores.length})</span>
          </h2>

          {filteredStores.length > 0 ? (
            <div className="store-grid">
              {filteredStores.map((store) => (
                <StoreCard key={store.domain} store={store} group={group} />
              ))}
            </div>
          ) : (
            <div className="store-directory__empty">
              <h3>{t('stores.noMatches')}</h3>
              <p>{t('stores.noMatchesText')}</p>
              <button type="button" onClick={() => setQuery('')}>
                {t('designers.clearSearch')}
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
