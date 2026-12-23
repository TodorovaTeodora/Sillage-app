import { expect, test } from '@playwright/test'

test('returns and filters the demo fragrance catalog', async ({ request }) => {
  const facetsResponse = await request.get('/api/fragrances/facets')
  expect(facetsResponse.ok()).toBe(true)
  expect(await facetsResponse.json()).toEqual(expect.objectContaining({
    manufacturerCount: 12,
    noteCount: expect.any(Number),
    earliestYear: 1925,
    latestYear: 2019,
    totalCount: 12,
    manufacturers: expect.arrayContaining(['Creed', 'Dior', 'Tom Ford']),
    designers: expect.arrayContaining([
      expect.objectContaining({
        name: 'Dior',
        perfumeCount: 1,
        knownFor: ['Sauvage'],
      }),
    ]),
  }))

  const searchResponse = await request.get('/api/fragrances', {
    params: {
      manufacturer: 'Dior',
      note: 'Bergamot',
      fromYear: 2010,
      toYear: 2020,
    },
  })
  expect(searchResponse.ok()).toBe(true)
  expect(await searchResponse.json()).toEqual([
    expect.objectContaining({
      id: 'sauvage',
      name: 'Sauvage',
      manufacturer: 'Dior',
    }),
  ])
})

test('registers a user and manages the collection through a session', async ({
  request,
}, testInfo) => {
  const email = `playwright-${Date.now()}-${testInfo.workerIndex}@example.com`
  const account = { email, password: 'Scent1' }

  const registerResponse = await request.post('/api/auth/register', {
    data: account,
  })
  expect(registerResponse.status()).toBe(201)
  expect(await registerResponse.json()).toEqual({
    email,
    username: null,
  })

  const currentUserResponse = await request.get('/api/auth/me')
  expect(currentUserResponse.ok()).toBe(true)
  expect(await currentUserResponse.json()).toEqual({
    email,
    username: null,
  })

  expect((await request.post('/api/collection/aventus')).status()).toBe(204)

  const savedCollection = await request.get('/api/collection')
  expect(savedCollection.ok()).toBe(true)
  expect(await savedCollection.json()).toEqual({
    fragranceIds: ['aventus'],
    items: [{ fragranceId: 'aventus', status: 'HAVE' }],
  })

  expect((await request.put('/api/collection/aventus', {
    data: { status: 'WANT' },
  })).status()).toBe(204)
  expect(await (await request.get('/api/collection')).json()).toEqual({
    fragranceIds: ['aventus'],
    items: [{ fragranceId: 'aventus', status: 'WANT' }],
  })

  expect((await request.delete('/api/collection/aventus')).status()).toBe(204)
  const emptyCollection = await request.get('/api/collection')
  expect(await emptyCollection.json()).toEqual({
    fragranceIds: [],
    items: [],
  })

  expect((await request.post('/api/auth/logout')).status()).toBe(204)
  expect((await request.get('/api/auth/me')).status()).toBe(401)
})
