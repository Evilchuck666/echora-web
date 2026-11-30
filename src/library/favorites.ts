import { useInfiniteQuery } from '@tanstack/react-query'
import { create } from 'zustand'
import { api, unwrap, unwrapEmpty } from '../api/client'
import { queryClient } from '../app/query-client'
import { useSession } from '../auth/tokens'
import { showToast } from '../components/toast'
import { nextPage } from './queries'

// Favorite tracks, albums and artists of the signed-in user. Every track, album and artist the API returns says
// whether it is one (`favorite`); what the user changes during the visit is kept here and wins over that, so every
// heart on screen (a list, the album page, the player) follows at once without fetching the lists again.

export type FavoriteKind = 'track' | 'album' | 'artist'

/** Changes made during this visit, by "kind:id". Forgotten on sign-out. */
const useChanges = create<Record<string, boolean | undefined>>()(() => ({}))

const changeKey = (kind: FavoriteKind, id: string) => `${kind}:${id}`

useSession.subscribe((session, previous) => {
  if (previous.signedIn && !session.signedIn) {
    useChanges.setState({}, true)
  }
})

/** What the user made of an item during this visit (undefined: nothing, the API's `favorite` holds). */
export function changedFavorite(kind: FavoriteKind, id: string): boolean | undefined {
  return useChanges.getState()[changeKey(kind, id)]
}

/** Whether an item is a favorite: as changed during this visit, else as the API said (`fromApi`). */
export function useIsFavorite(kind: FavoriteKind, id: string | undefined, fromApi: boolean | undefined): boolean {
  const changed = useChanges((changes) => (id === undefined ? undefined : changes[changeKey(kind, id)]))
  return changed ?? fromApi ?? false
}

function send(kind: FavoriteKind, id: string, favorite: boolean) {
  const params = { params: { path: { id } } }
  switch (kind) {
    case 'track':
      return favorite ? api.PUT('/api/tracks/{id}/favorite', params) : api.DELETE('/api/tracks/{id}/favorite', params)
    case 'album':
      return favorite ? api.PUT('/api/albums/{id}/favorite', params) : api.DELETE('/api/albums/{id}/favorite', params)
    case 'artist':
      return favorite ? api.PUT('/api/artists/{id}/favorite', params) : api.DELETE('/api/artists/{id}/favorite', params)
  }
}

/**
 * Adds an item to the favorites or removes it. The hearts change at once; if the API refuses, they change back and
 * a toast says so. `name` is what the toast calls it.
 */
export async function setFavorite(kind: FavoriteKind, id: string, favorite: boolean, name: string): Promise<void> {
  const key = changeKey(kind, id)
  const before = useChanges.getState()[key]
  useChanges.setState({ [key]: favorite })
  try {
    await unwrapEmpty(send(kind, id, favorite))
    // The list of favorites is out of date: fetched again the next time it is shown, not now, so the page on
    // screen keeps what was just removed, and it can be put back.
    void queryClient.invalidateQueries({ queryKey: ['favorites', kind], refetchType: 'none' })
  } catch {
    useChanges.setState({ [key]: before })
    showToast(favorite ? `Couldn't add “${name}” to your favorites.` : `Couldn't remove “${name}” from your favorites.`)
  }
}


export function useFavoriteTracks() {
  return useInfiniteQuery({
    queryKey: ['favorites', 'track'],
    queryFn: ({ pageParam }) => unwrap(api.GET('/api/favorites/tracks', { params: { query: { page: pageParam } } })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => nextPage(lastPage.view),
  })
}

export function useFavoriteAlbums() {
  return useInfiniteQuery({
    queryKey: ['favorites', 'album'],
    queryFn: ({ pageParam }) => unwrap(api.GET('/api/favorites/albums', { params: { query: { page: pageParam } } })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => nextPage(lastPage.view),
  })
}

export function useFavoriteArtists() {
  return useInfiniteQuery({
    queryKey: ['favorites', 'artist'],
    queryFn: ({ pageParam }) => unwrap(api.GET('/api/favorites/artists', { params: { query: { page: pageParam } } })),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => nextPage(lastPage.view),
  })
}

/** Every favorite track, newest first, loading every page: to play them all. */
export async function fetchAllFavoriteTracks() {
  const tracks = []
  let page: number | undefined = 1
  while (page !== undefined) {
    const result = await unwrap(api.GET('/api/favorites/tracks', { params: { query: { page } } }))
    tracks.push(...result.member)
    page = nextPage(result.view)
  }
  return tracks
}
