import { expect, test, type Page, type Route } from '@playwright/test'
import type { CollectionEntry, CollectionStatus, Fragrance } from '../../src/types'

const fragrances: Fragrance[] = [
  {
    id: 'noir-atelier',
    name: 'Noir Atelier',
    manufacturer: 'Maison Aurora',
    year: 2021,
    family: 'Woody Amber',
    concentration: 'Eau de Parfum',
    description: 'A warm composition that moves from citrus into woods.',
    pyramid: {
      top: ['Bergamot', 'Pink Pepper'],
      heart: ['Iris', 'Cedar'],
      base: ['Amber', 'Vetiver'],
    },
  },
  {
    id: 'coastal-bloom',
    name: 'Coastal Bloom',
    manufacturer: 'Blue House',
    year: 2023,
    family: 'Floral Aquatic',
    concentration: 'Eau de Toilette',
    description: 'Fresh marine notes wrapped around a soft floral heart.',
    pyramid: {
      top: ['Sea Salt', 'Mandarin'],
      heart: ['Jasmine', 'Neroli'],
      base: ['Musk', 'Driftwood'],
    },
  },
]

function json(route: Route, body: unknown, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  })
}

async function mockApi(
  page: Page,
  options: {
    authenticated?: boolean
    collection?: CollectionEntry[]
  } = {},
) {
  const collection = [...(options.collection ?? [])]

  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())

    if (url.pathname === '/api/auth/me') {
      if (options.authenticated) {
        await json(route, { email: 'collector@example.com', username: 'Collector' })
        return
      }
      await json(route, { detail: 'Not authenticated' }, 401)
      return
    }

    if (url.pathname === '/api/collection' && request.method() === 'GET') {
      await json(route, {
        fragranceIds: collection.map((entry) => entry.fragranceId),
        items: collection,
      })
      return
    }

    if (url.pathname.startsWith('/api/collection/')) {
      const fragranceId = decodeURIComponent(url.pathname.split('/').pop() ?? '')
      const existingIndex = collection.findIndex((entry) => entry.fragranceId === fragranceId)
      if (request.method() === 'DELETE') {
        if (existingIndex >= 0) collection.splice(existingIndex, 1)
        await route.fulfill({ status: 204 })
        return
      }
      if (request.method() === 'PUT') {
        const body = request.postDataJSON() as { status: CollectionStatus }
        const entry = { fragranceId, status: body.status }
        if (existingIndex >= 0) collection[existingIndex] = entry
        else collection.push(entry)
        await route.fulfill({ status: 204 })
        return
      }
    }

    if (url.pathname === '/api/fragrances/facets') {
      await json(route, {
        manufacturerCount: 2,
        noteCount: 12,
        earliestYear: 2021,
        latestYear: 2023,
        totalCount: fragrances.length,
        manufacturers: ['Blue House', 'Maison Aurora'],
        designers: [
          {
            id: 'blue-house',
            name: 'Blue House',
            country: 'France',
            type: 'designer',
            founded: 1998,
            perfumeCount: 1,
            knownFor: ['Coastal Bloom'],
          },
          {
            id: 'maison-aurora',
            name: 'Maison Aurora',
            country: 'Italy',
            type: 'niche',
            founded: 2015,
            perfumeCount: 1,
            knownFor: ['Noir Atelier'],
          },
        ],
      })
      return
    }

    if (url.pathname === '/api/fragrances') {
      const query = (url.searchParams.get('query') ?? '').toLowerCase()
      const manufacturers = url.searchParams.getAll('manufacturer')
      const results = fragrances.filter((fragrance) => {
        const matchesQuery =
          !query ||
          fragrance.name.toLowerCase().includes(query) ||
          fragrance.manufacturer.toLowerCase().includes(query)
        const matchesManufacturer =
          manufacturers.length === 0 ||
          manufacturers.includes(fragrance.manufacturer)
        return matchesQuery && matchesManufacturer
      })
      await json(route, results)
      return
    }

    if (url.pathname.startsWith('/api/fragrances/')) {
      const fragranceId = decodeURIComponent(url.pathname.split('/').pop() ?? '')
      const fragrance = fragrances.find((item) => item.id === fragranceId)
      if (fragrance) {
        await json(route, fragrance)
      } else {
        await json(route, { detail: 'Fragrance not found' }, 404)
      }
      return
    }

    if (url.pathname === '/api/media/fragrances') {
      await json(route, { images: {}, warnings: [] })
      return
    }

    if (url.pathname === '/api/media') {
      await json(route, {
        fragranceImage: null,
        noteImages: {},
        warnings: [],
      })
      return
    }

    await json(route, { detail: `Unhandled test request: ${url.pathname}` }, 404)
  })
}

test.beforeEach(async ({ page }) => {
  await mockApi(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Popular scents' })).toBeVisible()
})

test('searches and filters the fragrance catalog', async ({ page }) => {
  await expect(page.getByText('2 results', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Noir Atelier', level: 3 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Coastal Bloom', level: 3 })).toBeVisible()

  await page.getByRole('searchbox', {
    name: 'Search by fragrance or perfume house',
  }).fill('Noir')

  await expect(page.getByText('1 result', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Noir Atelier', level: 3 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Coastal Bloom', level: 3 })).toBeHidden()

  await page.getByRole('button', { name: 'Cancel' }).click()
  await page.getByText('Select brands', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Blue House' }).check()

  await expect(page.getByText('1 result', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Coastal Bloom', level: 3 })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Noir Atelier', level: 3 })).toBeHidden()
})

test('switches between all supported languages and remembers the selection', async ({ page }) => {
  const language = page.locator('.language-switcher select')

  await language.selectOption('de')
  await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  await expect(page.getByRole('heading', { name: 'Beliebte Düfte' })).toBeVisible()

  await language.selectOption('fr')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
  await expect(page.getByRole('heading', { name: 'Parfums populaires' })).toBeVisible()

  await language.selectOption('bg')
  await expect(page.locator('html')).toHaveAttribute('lang', 'bg')
  await expect(page.getByRole('heading', { name: 'Популярни аромати' })).toBeVisible()

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'bg')
  await expect(page.getByRole('heading', { name: 'Популярни аромати' })).toBeVisible()

  const fragranceCard = page.locator('article').filter({ hasText: 'Noir Atelier' })
  await fragranceCard.getByRole('button').last().click()
  const details = page.getByRole('dialog', { name: 'Noir Atelier' })
  await expect(details).toContainText(
    'Noir Atelier от Maison Aurora е представен през 2021 г.',
  )
  await expect(details).not.toContainText(
    'A warm composition that moves from citrus into woods.',
  )
})

test('opens fragrance details and closes them with Escape', async ({ page }) => {
  const fragranceCard = page.locator('article').filter({ hasText: 'Noir Atelier' })
  await fragranceCard.getByRole('button').last().click()

  const details = page.getByRole('dialog', { name: 'Noir Atelier' })
  await expect(details).toBeVisible()
  await expect(details.getByText('A warm composition that moves from citrus into woods.')).toBeVisible()
  await expect(details.getByRole('heading', { name: 'Note pyramid' })).toBeVisible()
  await expect(details.getByText('Bergamot', { exact: true })).toBeVisible()
  await expect(details.getByRole('group', {
    name: 'Your relationship with Noir Atelier',
  })).toBeVisible()
  const artworkBox = await details.locator('.drawer__visual .fragrance-artwork').boundingBox()
  expect(artworkBox?.y).toBeLessThan(150)

  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
})

test('offers have, want, and had choices and asks guests to log in', async ({ page }) => {
  const selector = page.getByRole('group', {
    name: 'Your relationship with Noir Atelier',
  })
  await expect(selector.getByRole('button', { name: 'Mark Noir Atelier as I have it' })).toBeVisible()
  await expect(selector.getByRole('button', { name: 'Mark Noir Atelier as I had it' })).toBeVisible()
  await selector.getByRole('button', { name: 'Mark Noir Atelier as I want it' }).click()

  const authDialog = page.getByRole('dialog', { name: 'Welcome back' })
  await expect(authDialog).toBeVisible()
  await expect(authDialog).toContainText(
    'Please log in or register before organizing fragrances in My collection.',
  )

  await authDialog.getByRole('tab', { name: 'Register' }).click()
  const registrationDialog = page.getByRole('dialog', { name: 'Create an account' })
  await registrationDialog.getByLabel('Email').fill('tester@example.com')
  await registrationDialog.getByLabel('Password').fill('weak')
  await registrationDialog.getByRole('button', { name: 'Create account' }).click()

  await expect(registrationDialog.getByRole('alert')).toHaveText(
    'Password must be at least 5 characters and include an uppercase letter and a number.',
  )
})

test('shows separate collection shelves and moves fragrances between them', async ({ page }) => {
  await page.unroute('**/api/**')
  await mockApi(page, {
    authenticated: true,
    collection: [
      { fragranceId: 'noir-atelier', status: 'HAVE' },
      { fragranceId: 'coastal-bloom', status: 'WANT' },
    ],
  })
  await page.goto('/collection')

  const haveShelf = page.locator('.collection-shelf--have')
  const hadShelf = page.locator('.collection-shelf--had')
  const wantShelf = page.locator('.collection-shelf--want')

  await expect(haveShelf.getByRole('heading', { name: 'I have it' })).toBeVisible()
  await expect(hadShelf.getByRole('heading', { name: 'I had it' })).toBeVisible()
  await expect(wantShelf.getByRole('heading', { name: 'I want it' })).toBeVisible()
  await expect(haveShelf.getByRole('heading', { name: 'Noir Atelier' })).toBeVisible()
  await expect(wantShelf.getByRole('heading', { name: 'Coastal Bloom' })).toBeVisible()

  await haveShelf.getByRole('button', { name: 'Mark Noir Atelier as I had it' }).click()
  await expect(haveShelf.getByRole('heading', { name: 'Noir Atelier' })).toBeHidden()
  await expect(hadShelf.getByRole('heading', { name: 'Noir Atelier' })).toBeVisible()
})

test('navigates to and searches the trusted stores directory', async ({ page }) => {
  await page.getByRole('link', { name: 'Trusted stores' }).click()

  await expect(page).toHaveURL('/trusted-stores')
  await expect(page.getByRole('heading', {
    name: 'Trusted cosmetics and fragrance stores',
  })).toBeVisible()
  await expect(page.getByText('14 trusted stores', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', {
    name: 'Visit Parfuim.bg at parfuim.bg',
  })).toHaveAttribute('href', 'https://parfuim.bg')

  const search = page.getByRole('searchbox', { name: 'Search trusted stores' })
  await search.fill('douglas')
  await expect(page.getByText('1 trusted store', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', {
    name: 'Visit Douglas Bulgaria at douglas.bg',
  })).toBeVisible()

  await search.fill('')
  await page.getByRole('tab', { name: 'Stores abroad (10)' }).click()
  await expect(page.getByText('10 trusted stores', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', {
    name: 'Visit Agoratopia at agoratopia.com',
  })).toHaveAttribute('href', 'https://agoratopia.com')
})

test('browses designers and opens a brand perfume list', async ({ page }) => {
  await page.getByRole('link', { name: 'Designers' }).click()

  await expect(page).toHaveURL('/designers')
  await expect(page.getByRole('heading', {
    name: 'Perfume designers',
    exact: true,
  })).toBeVisible()
  await expect(page.locator('.designer-card')).toHaveCount(2)

  const search = page.getByRole('searchbox', { name: 'Search perfume designers' })
  await search.fill('Maison')
  await expect(page.locator('.designer-card')).toHaveCount(1)

  await page.locator('.designer-card').filter({ hasText: 'Maison Aurora' }).click()
  await expect(page).toHaveURL('/designers/Maison%20Aurora')
  await expect(page.getByRole('heading', {
    name: 'Perfumes by Maison Aurora',
  })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Noir Atelier' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Coastal Bloom' })).toBeHidden()

  await page.getByRole('link', { name: 'Open Noir Atelier' }).click()
  await expect(page).toHaveURL('/fragrances/noir-atelier')
})
