import type { Page } from '@playwright/test'
import { expect, test } from '../support/fixtures.ts'

// The app's links have no href, so the browser shows no URL at the bottom of the window (src/components/Link.tsx),
// and still work as links.

const library = (page: Page) => page.getByRole('navigation', { name: 'Library' })
const player = (page: Page) => page.getByRole('region', { name: 'Player' })

test.beforeEach(async ({ signIn }) => signIn())

test('no link shows its URL: none has an href', async ({ page }) => {
  // The header, the sidebar and the album cards.
  await expect(page.getByRole('main').getByRole('link', { name: /Ace of Spades/ })).toBeVisible()
  await expect(page.locator('a[href]')).toHaveCount(0)

  // An album playing: its page, the player bar and Now playing.
  await page.getByRole('main').getByRole('link', { name: /Killer/ }).click()
  await page.getByRole('main').getByRole('button', { name: 'Play', exact: true }).click()
  await player(page).getByRole('button', { name: 'Now playing' }).click()
  const nowPlaying = page.getByRole('region', { name: /^Now playing:/ })
  await expect(nowPlaying.getByRole('link', { name: 'Alice Cooper' })).toBeVisible()
  await expect(player(page).getByRole('link').first()).toBeVisible()
  await expect(page.locator('a[href]')).toHaveCount(0)
})

test('Ctrl+click and a middle click open a link in a new tab, and the page stays', async ({ page, context }) => {
  const [album] = await Promise.all([
    context.waitForEvent('page'),
    page.getByRole('main').getByRole('link', { name: /Ace of Spades/ }).click({ modifiers: ['ControlOrMeta'] }),
  ])
  await expect(album).toHaveURL(/\/albums\/.+/)
  // Signed in there too: the session is shared by the tabs.
  await expect(album.getByRole('heading', { name: 'Ace of Spades', level: 1 })).toBeVisible()
  await expect(page).toHaveURL('/')

  const [artists] = await Promise.all([context.waitForEvent('page'), library(page).getByRole('link', { name: 'Artists' }).click({ button: 'middle' })])
  await expect(artists).toHaveURL('/artists')
  await expect(artists.getByRole('heading', { name: 'Artists', level: 1 })).toBeVisible()
  await expect(page).toHaveURL('/')
  await expect(library(page).getByRole('link', { name: 'Recently added' })).toHaveAttribute('aria-current', 'page')
})

test('Enter follows a focused link', async ({ page }) => {
  await library(page).getByRole('link', { name: 'Artists' }).focus()
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL('/artists')
  await expect(library(page).getByRole('link', { name: 'Artists' })).toHaveAttribute('aria-current', 'page')
})
