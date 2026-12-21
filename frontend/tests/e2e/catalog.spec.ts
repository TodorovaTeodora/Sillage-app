import { expect, test, type Page, type Route } from '@playwright/test'
import type { Fragrance } from '../../src/types'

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

async function mockApi(page: Page) {
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())

    if (url.pathname === '/api/auth/me') {
      await json(route, { detail: 'Not authenticated' }, 401)
      return
    }

    if (url.pathname === '/api/fragrances/facets') {
      await json(route, {
        manufacturerCount: 2,
        noteCount: 12,
        earliestYear: 2021,
        latestYear: 2023,
        totalCount: fragrances.length,
        manufacturers: ['Blue House', 'Maison Aurora'],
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

test('opens fragrance details and closes them with Escape', async ({ page }) => {
  const fragranceCard = page.locator('article').filter({ hasText: 'Noir Atelier' })
  await fragranceCard.getByRole('button').last().click()

  const details = page.getByRole('dialog', { name: 'Noir Atelier' })
  await expect(details).toBeVisible()
  await expect(details.getByText('A warm composition that moves from citrus into woods.')).toBeVisible()
  await expect(details.getByRole('heading', { name: 'Note pyramid' })).toBeVisible()
  await expect(details.getByText('Bergamot', { exact: true })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(details).toBeHidden()
})

test('asks guests to log in before saving a fragrance', async ({ page }) => {
  await page.getByRole('button', {
    name: 'Add Noir Atelier to my collection',
  }).click()

  const authDialog = page.getByRole('dialog', { name: 'Welcome back' })
  await expect(authDialog).toBeVisible()
  await expect(authDialog).toContainText(
    'Please log in or register before adding fragrances to My collection.',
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
