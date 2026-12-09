import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'

// The mock library: Accept and Motörhead are Heavy Metal, Alice Cooper "Hard Rock/Shock Rock" (a name with a slash).

const player = (page: Page) => page.getByRole('region', { name: 'Player' })
const queuePanel = (page: Page) => page.getByRole('complementary', { name: 'Queue' })

/** The titles listed under "Next up", in order. */
async function upNext(page: Page): Promise<string[]> {
  const rows = queuePanel(page).getByRole('region', { name: 'Next up' }).getByRole('button', { name: /^Play / })
  return (await rows.evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label')))).map((label) => label!.slice('Play '.length))
}

test.beforeEach(async ({ signIn }) => signIn())

test('Genres lists the genres of the library, and a genre shows its artists and albums', async ({ page, api }) => {
  await page.getByRole('navigation', { name: 'Library' }).getByRole('link', { name: 'Genres' }).click()
  await expect(page).toHaveURL('/genres')
  await expect(page.getByRole('heading', { name: 'Genres', level: 1 })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('2 genres')
  const genres = page.getByRole('list', { name: 'Genres' }).getByRole('listitem')
  await expect(genres).toHaveText(['Hard Rock/Shock Rock1 artist · 1 album', 'Heavy Metal2 artists · 3 albums'])

  await genres.getByRole('link', { name: /Heavy Metal/ }).click()
  await expect(page).toHaveURL('/genres/Heavy%20Metal')
  await expect(page.getByRole('heading', { name: 'Heavy Metal', level: 1 })).toBeVisible()
  await expect(page.getByRole('main')).toContainText('2 artists · 3 albums · 11 tracks')
  await expect(page.getByRole('list', { name: 'Artists of Heavy Metal' }).getByRole('listitem')).toHaveText(['Accept', 'MMotörhead'])
  // In the order of the library, each with its artist.
  await expect(page.getByRole('list', { name: 'Albums of Heavy Metal' }).getByRole('listitem')).toHaveText([
    /^BreakerAccept · 1981/,
    /^Balls to the WallAccept · 1983/,
    /^Ace of SpadesMotörhead · 1980/,
  ])
  // Only Accept's albums have covers: two are too few for a mosaic, the first one stands for them.
  await expect(page.locator('main header img')).toHaveAttribute('src', new RegExp(`/api/albums/${api.albumTitled('Breaker').id}/cover`))

  await page.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link', { name: 'Genres' }).click()
  await expect(page).toHaveURL('/genres')
})

test('Play plays every track of the genre, in the order of the library', async ({ page }) => {
  await page.goto('/genres/Heavy%20Metal')
  await page.getByRole('main').getByRole('button', { name: 'Play', exact: true }).click()

  await expect(player(page).getByRole('link').first()).toHaveText('Starlight')
  await expect(page.getByRole('main').getByRole('button', { name: 'Pause', exact: true })).toBeVisible()
  const button = player(page).getByRole('button', { name: 'Queue' })
  if ((await button.getAttribute('aria-expanded')) !== 'true') {
    await button.click()
  }
  await expect.poll(() => upNext(page)).toEqual([
    'Breaker',
    'Run If You Can',
    'Balls to the Wall',
    'London Leatherboys',
    'Fight It Back',
    'Head Over Heels',
    "Losing More Than You've Ever Had",
    'Love Child',
    'Ace of Spades',
    'Love Me Like a Reptile',
  ])

  // Now playing links to the genre of the track.
  await player(page).getByRole('button', { name: 'Now playing' }).click()
  await page.getByRole('region', { name: /^Now playing:/ }).getByRole('link', { name: 'Heavy Metal' }).click()
  await expect(page.getByRole('heading', { name: 'Heavy Metal', level: 1 })).toBeVisible()
})

test("an album links to its genre, whose name may hold a slash", async ({ page }) => {
  await page.getByRole('searchbox', { name: 'Search the library' }).fill('Killer')
  await page.getByRole('region', { name: 'Albums' }).getByRole('link', { name: /Killer/ }).click()
  await expect(page.getByRole('heading', { name: 'Killer', level: 1 })).toBeVisible()

  await page.getByRole('main').getByRole('link', { name: 'Hard Rock/Shock Rock' }).click()
  await expect(page).toHaveURL('/genres/Hard%20Rock%2FShock%20Rock')
  await expect(page.getByRole('heading', { name: 'Hard Rock/Shock Rock', level: 1 })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Artists of Hard Rock/Shock Rock' }).getByRole('listitem')).toHaveText(['Alice Cooper'])

  // Typed with its slash as it is, the page is the same.
  await page.goto('/genres/Hard Rock/Shock Rock')
  await expect(page.getByRole('main')).toContainText('1 artist · 1 album · 3 tracks')
})

test("a genre no track has says so", async ({ page }) => {
  await page.goto('/genres/Polka')

  await expect(page.getByRole('main')).toContainText('No track of the library has this genre.')
})
