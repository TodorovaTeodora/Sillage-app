import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { getFacets, getFragranceImages, getFragrances } from '../api'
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
  return (
    <header className="site-header">
      <a className="brand" href="/" aria-label="Sillage home">
        <span className="brand__mark">S</span>
        <span className="brand__name">Sillage</span>
      </a>
      <nav aria-label="Primary navigation">
        <a href="/#discover">Discover</a>
        <a
          className="nav-designers nav-designers--active"
          href="/designers"
          aria-current="page"
        >
          <DesignersIcon />
          Designers
        </a>
        <a className="nav-favorite" href="/collection">
          <HeartIcon />
          My collection
        </a>
        <a className="nav-stores" href="/trusted-stores">
          <StoreIcon />
          Trusted stores
        </a>
        <AuthControls />
      </nav>
    </header>
  )
}

function DesignersFooter() {
  return (
    <footer>
      <a className="brand brand--footer" href="/">
        <span className="brand__mark">S</span>
        <span className="brand__name">Sillage</span>
      </a>
      <p>Explore perfume houses and every scent in their catalog.</p>
      <a
        className="data-credit"
        href="https://10ml.com/perfume-api"
        target="_blank"
        rel="noopener noreferrer"
      >
        Data: 10ML Fragrance Index
      </a>
    </footer>
  )
}

export function DesignersPage() {
  const [designers, setDesigners] = useState<Designer[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Perfume designers | Sillage'
    const controller = new AbortController()
    getFacets(controller.signal)
      .then((facets) => setDesigners(facets.designers))
      .catch((requestError: Error) => {
        if (requestError.name !== 'AbortError') setError(requestError.message)
      })
      .finally(() => setLoading(false))
    return () => controller.abort()
  }, [])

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
        left.name.localeCompare(right.name))
      .slice(0, 12),
    [filteredDesigners],
  )

  const designerGroups = useMemo(() => {
    const groups = new Map<string, Designer[]>()
    filteredDesigners
      .slice()
      .sort((left, right) => left.name.localeCompare(right.name))
      .forEach((designer) => {
        const firstCharacter = designer.name.charAt(0).toUpperCase()
        const letter = alphabet.includes(firstCharacter) ? firstCharacter : '#'
        groups.set(letter, [...(groups.get(letter) ?? []), designer])
      })
    return groups
  }, [filteredDesigners])

  return (
    <div className="app-shell designers-page">
      <DesignersHeader />
      <main className="designers-page__main">
        <section className="designers-page__heading">
          <span className="section-kicker">The perfume house directory</span>
          <h1>Perfume designers</h1>
          <p>
            Browse every brand in the Sillage archive and open its complete
            list of indexed perfumes.
          </p>
        </section>

        <div className="designer-search">
          <SearchIcon />
          <label className="sr-only" htmlFor="designer-search">
            Search perfume designers
          </label>
          <input
            id="designer-search"
            type="search"
            value={query}
            placeholder="Search a designer, country, or known perfume"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {error && (
          <section className="designer-status" role="alert">
            <h2>The designer directory could not be reached</h2>
            <p>{error}</p>
          </section>
        )}

        {!error && loading && (
          <div className="designer-card-grid" aria-label="Loading perfume designers">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <span className="designer-card designer-card--loading" key={item} />
            ))}
          </div>
        )}

        {!error && !loading && filteredDesigners.length === 0 && (
          <section className="designer-status">
            <h2>No matching designers</h2>
            <p>Try another brand, country, or perfume name.</p>
            <button type="button" onClick={() => setQuery('')}>Clear search</button>
          </section>
        )}

        {!error && !loading && filteredDesigners.length > 0 && (
          <>
            <section className="popular-designers" aria-labelledby="popular-designers-title">
              <div className="designer-section-heading">
                <div>
                  <span className="section-kicker">Browse the catalog</span>
                  <h2 id="popular-designers-title">
                    {query ? 'Matching designers' : 'Some of the most popular designers'}
                  </h2>
                </div>
                <p>{filteredDesigners.length} designers</p>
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
                        {designer.country ?? 'International perfume house'}
                        {designer.founded ? ` / Est. ${designer.founded}` : ''}
                      </small>
                    </span>
                    <span className="designer-card__count">
                      {designer.perfumeCount}
                      <small>perfumes</small>
                    </span>
                  </a>
                ))}
              </div>
            </section>

            <section className="designer-directory" aria-labelledby="designer-directory-title">
              <div className="designer-section-heading">
                <div>
                  <span className="section-kicker">A-Z directory</span>
                  <h2 id="designer-directory-title">All perfume designers</h2>
                </div>
              </div>
              <nav className="designer-alphabet" aria-label="Designer alphabet">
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
  const [designer, setDesigner] = useState<Designer | null>(null)
  const [fragrances, setFragrances] = useState<Fragrance[]>([])
  const [images, setImages] = useState<Record<string, MediaAsset>>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = `${designerName} perfumes | Sillage`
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
  }, [designerName])

  return (
    <div className="app-shell designer-fragrances-page">
      <DesignersHeader />
      <main className="designer-fragrances__main">
        <a className="designer-fragrances__back" href="/designers">
          Back to all designers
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
            <span className="section-kicker">Perfume house</span>
            <h1>{designerName}</h1>
            <p>
              {designer?.country ?? 'International perfume house'}
              {designer?.founded ? ` / Founded ${designer.founded}` : ''}
              {designer?.type ? ` / ${designer.type.replaceAll('-', ' ')}` : ''}
            </p>
          </div>
        </section>

        {error && (
          <section className="designer-status" role="alert">
            <h2>The perfume list could not be reached</h2>
            <p>{error}</p>
          </section>
        )}

        {!error && loading && (
          <div className="designer-fragrance-grid" aria-label={`Loading ${designerName} perfumes`}>
            {[0, 1, 2, 3].map((item) => (
              <span className="designer-fragrance-card designer-card--loading" key={item} />
            ))}
          </div>
        )}

        {!error && !loading && fragrances.length === 0 && (
          <section className="designer-status">
            <h2>No perfumes found for this designer</h2>
            <p>The brand may not have indexed fragrances in the current data provider.</p>
            <a href="/designers">Browse all designers</a>
          </section>
        )}

        {!error && !loading && fragrances.length > 0 && (
          <section aria-labelledby="designer-perfumes-title">
            <div className="designer-section-heading">
              <div>
                <span className="section-kicker">The collection</span>
                <h2 id="designer-perfumes-title">Perfumes by {designerName}</h2>
              </div>
              <p>{fragrances.length} {fragrances.length === 1 ? 'perfume' : 'perfumes'}</p>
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
                    aria-label={`Open ${fragrance.name}`}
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
                    <span>{fragrance.year ?? 'Year unknown'}</span>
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
