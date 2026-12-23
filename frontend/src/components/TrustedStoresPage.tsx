import { useEffect, useMemo, useState } from 'react'
import { AuthControls } from './AuthControls'
import {
  ArrowUpRightIcon,
  DesignersIcon,
  HeartIcon,
  SearchIcon,
  ShieldCheckIcon,
  StoreIcon,
} from './Icons'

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
  return (
    <a
      className={`store-card${featured ? ' store-card--featured' : ''}`}
      href={store.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Visit ${store.name} at ${store.domain}`}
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
            Trusted
          </span>
          <span>
            {group === 'bulgarian'
              ? 'Bulgarian store'
              : 'Store abroad - check delivery'}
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
  const [group, setGroup] = useState<StoreGroup>('bulgarian')
  const [query, setQuery] = useState('')

  useEffect(() => {
    document.title = 'Trusted stores | Sillage'
  }, [])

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
    group === 'bulgarian' ? 'Bulgarian stores' : 'Stores abroad'

  return (
    <div className="app-shell trusted-stores-page">
      <header className="site-header">
        <a className="brand" href="/" aria-label="Sillage home">
          <span className="brand__mark">S</span>
          <span className="brand__name">Sillage</span>
        </a>
        <nav aria-label="Primary navigation">
          <a href="/#discover">Discover</a>
          <a className="nav-designers" href="/designers">
            <DesignersIcon />
            Designers
          </a>
          <a className="nav-favorite" href="/collection">
            <HeartIcon />
            My collection
          </a>
          <a
            className="nav-stores nav-stores--active"
            href="/trusted-stores"
            aria-current="page"
          >
            <StoreIcon />
            Trusted stores
          </a>
          <AuthControls />
        </nav>
      </header>

      <main className="trusted-stores__main">
        <section className="trusted-stores__heading">
          <span className="section-kicker">Shop with confidence</span>
          <h1>Trusted cosmetics and fragrance stores</h1>
          <p>
            A curated starting point for discovering beauty and fragrance
            retailers in Bulgaria and abroad.
          </p>
        </section>

        <div className="store-search">
          <SearchIcon />
          <label className="sr-only" htmlFor="store-search">
            Search trusted stores
          </label>
          <input
            id="store-search"
            type="search"
            value={query}
            placeholder="Search for a store or domain"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        <p className="trusted-stores__notice">
          Trusted means included in Sillage&apos;s curated list. Always check
          delivery, returns, taxes, and authenticity policies with the store.
        </p>

        <div className="store-tabs" role="tablist" aria-label="Store location">
          <button
            type="button"
            role="tab"
            aria-selected={group === 'bulgarian'}
            onClick={() => setGroup('bulgarian')}
          >
            Bulgarian stores ({bulgarianStores.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={group === 'foreign'}
            onClick={() => setGroup('foreign')}
          >
            Stores abroad ({foreignStores.length})
          </button>
        </div>

        <p className="trusted-stores__count" aria-live="polite">
          {filteredStores.length} trusted {filteredStores.length === 1 ? 'store' : 'stores'}
        </p>

        {featuredVisible && (
          <section className="partner-store" aria-labelledby="partner-store-title">
            <h2 id="partner-store-title">Featured store</h2>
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
              <h3>No matching stores</h3>
              <p>Try another store name or domain.</p>
              <button type="button" onClick={() => setQuery('')}>
                Clear search
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
