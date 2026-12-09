import { showToast } from '../components/toast'
import { fetchTracksPage, nextPage, pageNumber, type TrackFilter } from '../library/queries'
import { extendQueue, playQueue } from './engine'
import { usePlayer, type PlayerTrack } from './store'

/** The origin of a queue made of the whole library. */
export const LIBRARY = 'library'

/** Increases on every start, so a previous loading still under way stops. */
let run = 0

/**
 * Plays the whole library: in its order (album artists by name, their albums by year, then disc and track number),
 * or with shuffle on, from a random track of it in any order. The music starts with the first page of tracks loaded
 * (a random one with shuffle) and the other pages join the queue meanwhile, so a large library doesn't keep it
 * waiting. Starting another queue stops the loading.
 */
export function playLibrary(): Promise<void> {
  return playEveryPage({}, LIBRARY, { empty: 'The library is empty.', failed: "Couldn't load the whole library." })
}

/** The origin of a queue made of every track of a genre. */
export const genreOrigin = (name: string) => `genre:${name}`

/** Plays every track of a genre, in the order of the library or shuffled, as playLibrary() plays the library. */
export function playGenre(name: string): Promise<void> {
  return playEveryPage({ genre: name }, genreOrigin(name), { empty: `No tracks of ${name}.`, failed: `Couldn't load every track of ${name}.` })
}

/** Plays every page of tracks of a filter (none for the library), starting with one and adding the others meanwhile. */
async function playEveryPage(filter: TrackFilter, origin: string, messages: { empty: string; failed: string }): Promise<void> {
  const current = ++run
  try {
    const first = await fetchTracksPage(1, filter)
    if (current !== run) {
      return
    }
    if (first.member.length === 0) {
      showToast(messages.empty)
      return
    }
    const lastPage = pageNumber(first.view?.last) ?? 1
    const startPage = usePlayer.getState().shuffle ? 1 + Math.floor(Math.random() * lastPage) : 1
    const start = startPage === 1 ? first : await fetchTracksPage(startPage, filter)
    if (current !== run) {
      return
    }
    playQueue(start.member, { origin })

    for (let page = 1; page <= lastPage; page++) {
      if (page === startPage) {
        continue
      }
      const result = page === 1 ? first : await fetchTracksPage(page, filter)
      if (current !== run || !extendQueue(result.member, origin)) {
        return
      }
    }
  } catch {
    if (current === run) {
      showToast(messages.failed)
    }
  }
}

/**
 * Plays the library from one of its tracks (the Tracks page): the tracks already loaded there come first, from that
 * one (the others in any order with shuffle on), and the pages after them join the queue meanwhile, as playLibrary()
 * does. `nextToLoad` is the first page not loaded yet; undefined when every page is.
 */
export async function playLibraryFrom(loaded: PlayerTrack[], index: number, nextToLoad: number | undefined): Promise<void> {
  const current = ++run
  playQueue(loaded, { startIndex: index, origin: LIBRARY })
  try {
    let page = nextToLoad
    while (page !== undefined) {
      const result = await fetchTracksPage(page)
      if (current !== run || !extendQueue(result.member, LIBRARY)) {
        return
      }
      page = nextPage(result.view)
    }
  } catch {
    if (current === run) {
      showToast("Couldn't load the whole library.")
    }
  }
}
