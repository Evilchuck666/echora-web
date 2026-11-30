import { useEffect, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { InfiniteScrollTrigger } from '../components/InfiniteScrollTrigger'
import { AlbumCard, ArtistCard } from '../components/LibraryCards'
import { QueryError } from '../components/QueryError'
import { Spinner } from '../components/Spinner'
import { Tab, Tabs } from '../components/Tabs'
import { TrackItem } from '../components/TrackItem'
import { plural } from '../library/format'
import { useFavoriteAlbums, useFavoriteArtists, useFavoriteTracks, type FavoriteKind } from '../library/favorites'
import { playQueue, togglePlay } from '../player/engine'
import { PauseIcon, PlayIcon } from '../player/icons'
import { usePlayer } from '../player/store'

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'

/** The origin of a queue made of the favorite tracks. */
const FAVORITES = 'favorites'

/** The last tab shown, kept in this browser. */
const TAB_KEY = 'echora.favoritesTab'
/** The key before the app and the API moved to American spelling (2026-11-30), read until the new one is written. */
const OLD_TAB_KEY = 'echora.favouritesTab'

const TABS: Record<FavoriteKind, string> = { artist: 'artists', album: 'albums', track: 'tracks' }

/** The tab /favorites opens on: the last one shown, else Artists, the first one. */
function rememberedTab(): string {
  try {
    const tab = localStorage.getItem(TAB_KEY) ?? localStorage.getItem(OLD_TAB_KEY)
    return tab && Object.values(TABS).includes(tab) ? tab : TABS.artist
  } catch {
    return TABS.artist
  }
}

/** /favorites (the sidebar's link): to the tab shown last. */
export function FavoritesRedirect() {
  return <Navigate to={`/favorites/${rememberedTab()}`} replace />
}

/** The user's favorite artists, albums or tracks (one tab each, newest first). The tab shown is remembered. */
export function FavoritesPage({ kind }: { kind: FavoriteKind }) {
  useEffect(() => {
    try {
      localStorage.setItem(TAB_KEY, TABS[kind])
    } catch {
      // No storage (a private window): /favorites opens on Artists.
    }
  }, [kind])

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <h1 className="text-3xl font-semibold tracking-tight">Favorites</h1>
      <Tabs label="Favorites">
        {/* In the sidebar's order. */}
        <Tab to="/favorites/artists">Artists</Tab>
        <Tab to="/favorites/albums">Albums</Tab>
        <Tab to="/favorites/tracks">Tracks</Tab>
      </Tabs>
      {kind === 'track' ? <FavoriteTracks /> : kind === 'album' ? <FavoriteAlbums /> : <FavoriteArtists />}
    </main>
  )
}

function FavoriteTracks() {
  const tracks = useFavoriteTracks()
  const members = tracks.data?.pages.flatMap((page) => page.member) ?? []
  const total = tracks.data?.pages[0]?.totalItems
  const isCurrent = usePlayer((state) => state.origin === FAVORITES && state.index >= 0)
  const playing = usePlayer((state) => state.playing) && isCurrent

  /** Every favorite track, loading the pages not shown yet. */
  async function allTracks() {
    if (!tracks.hasNextPage) {
      return members
    }
    let result = await tracks.fetchNextPage()
    while (result.hasNextPage && !result.isFetchNextPageError) {
      result = await result.fetchNextPage()
    }
    return result.data?.pages.flatMap((page) => page.member) ?? members
  }

  /** Queues every favorite and plays from the given one: the first, or a random one when shuffle is on. */
  async function playFrom(index?: number) {
    playQueue(await allTracks(), { startIndex: index, origin: FAVORITES })
  }

  return (
    <List
      query={tracks}
      empty="No favorite tracks yet: press the heart of a track to keep it here."
      header={
        <div className="mb-4 flex items-center gap-4">
          <button
            type="button"
            onClick={() => (isCurrent ? togglePlay() : void playFrom())}
            className="inline-flex items-center gap-2 rounded-full bg-violet-600 py-2 pr-5 pl-4 font-medium text-white hover:bg-violet-500"
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            {playing ? 'Pause' : 'Play'}
          </button>
          {total !== undefined && <p className="text-sm text-neutral-400">{plural(total, 'track')}</p>}
        </div>
      }
      count={members.length}
    >
      <ul>
        {members.map((track, index) => (
          <li key={track.id}>
            <TrackItem track={track} onPlay={() => void playFrom(index)} />
          </li>
        ))}
      </ul>
    </List>
  )
}

function FavoriteAlbums() {
  const albums = useFavoriteAlbums()
  const members = albums.data?.pages.flatMap((page) => page.member) ?? []

  return (
    <List query={albums} empty="No favorite albums yet: press the heart on an album's page to keep it here." count={members.length}>
      <ul className={GRID}>
        {members.map((album) => (
          <li key={album.id}>
            <AlbumCard album={album} showArtist />
          </li>
        ))}
      </ul>
    </List>
  )
}

function FavoriteArtists() {
  const artists = useFavoriteArtists()
  const members = artists.data?.pages.flatMap((page) => page.member) ?? []

  return (
    <List query={artists} empty="No favorite artists yet: press the heart on an artist's page to keep them here." count={members.length}>
      <ul className={GRID}>
        {members.map((artist) => (
          <li key={artist.id}>
            <ArtistCard artist={artist} />
          </li>
        ))}
      </ul>
    </List>
  )
}

interface ListProps {
  query: Parameters<typeof InfiniteScrollTrigger>[0] & {
    isPending: boolean
    isLoadingError: boolean
    error: Error | null
    refetch: () => unknown
  }
  /** Shown when there is nothing yet. */
  empty: string
  header?: ReactNode
  count: number
  children: ReactNode
}

/** A list of favorites as it loads: spinner, error, empty message, or the items and more as they are scrolled to. */
function List({ query, empty, header, count, children }: ListProps) {
  if (query.isPending) {
    return (
      <div className="flex justify-center py-12">
        <Spinner />
      </div>
    )
  }
  if (query.isLoadingError && query.error) {
    return <QueryError error={query.error} retry={query.refetch} />
  }
  if (count === 0) {
    return <p className="py-12 text-center text-neutral-400">{empty}</p>
  }
  return (
    <>
      {header}
      {children}
      <InfiniteScrollTrigger {...query} />
    </>
  )
}
