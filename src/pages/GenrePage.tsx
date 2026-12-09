import { useState } from 'react'
import { useParams } from 'react-router'
import { Breadcrumbs } from '../components/Breadcrumbs'
import { CoverMosaic } from '../components/CoverMosaic'
import { InfiniteScrollTrigger } from '../components/InfiniteScrollTrigger'
import { AlbumCard, ArtistCard } from '../components/LibraryCards'
import { QueryError } from '../components/QueryError'
import { Spinner } from '../components/Spinner'
import { plural } from '../library/format'
import { useGenre, useGenreAlbums, useGenreArtists } from '../library/queries'
import { togglePlay } from '../player/engine'
import { PauseIcon, PlayIcon } from '../player/icons'
import { genreOrigin, playGenre } from '../player/library'
import { usePlayer } from '../player/store'

const GRID = 'grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'

/**
 * A genre (`/genres/{name}`, the rest of the path, so a name with a slash works either encoded or not): its artists
 * and its albums, and Play for every track of it.
 */
export function GenrePage() {
  const name = useParams()['*'] ?? ''
  const genre = useGenre(name)
  const artists = useGenreArtists(name)
  const albums = useGenreAlbums(name)
  const artistList = artists.data?.pages.flatMap((page) => page.member) ?? []
  const albumList = albums.data?.pages.flatMap((page) => page.member) ?? []

  if (genre.isLoadingError) {
    return (
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <Breadcrumbs items={[{ label: 'Genres', to: '/genres' }]} />
        <QueryError error={genre.error} retry={genre.refetch} notFound="No track of the library has this genre." />
      </main>
    )
  }

  const facts = genre.data
    ? [plural(genre.data.artistCount ?? 0, 'artist'), plural(genre.data.albumCount ?? 0, 'album'), plural(genre.data.trackCount ?? 0, 'track')].join(' · ')
    : ' '

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <Breadcrumbs items={[{ label: 'Genres', to: '/genres' }, { label: name }]} />
      <header className="mb-8 flex flex-col gap-6 sm:flex-row sm:items-end">
        <CoverMosaic covers={genre.data?.covers ?? []} className="w-48 shrink-0 shadow-lg sm:w-56" />
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wider text-neutral-400 uppercase">Genre</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight break-words sm:text-4xl">{name}</h1>
          <p className="mt-2 text-sm text-neutral-400">{facts}</p>
          <div className="mt-5">
            <PlayGenreButton name={name} disabled={!genre.data} />
          </div>
        </div>
      </header>

      <section aria-labelledby="genre-artists" className="mb-10">
        <h2 id="genre-artists" className="mb-4 text-xl font-semibold">
          Artists
        </h2>
        {artists.isPending ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : artists.isLoadingError ? (
          <QueryError error={artists.error} retry={artists.refetch} />
        ) : (
          <>
            <ul aria-label={`Artists of ${name}`} className={GRID}>
              {artistList.map((artist) => (
                <li key={artist.id}>
                  <ArtistCard artist={artist} />
                </li>
              ))}
            </ul>
            <InfiniteScrollTrigger {...artists} />
          </>
        )}
      </section>

      <section aria-labelledby="genre-albums">
        <h2 id="genre-albums" className="mb-4 text-xl font-semibold">
          Albums
        </h2>
        {albums.isPending ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : albums.isLoadingError ? (
          <QueryError error={albums.error} retry={albums.refetch} />
        ) : (
          <>
            <ul aria-label={`Albums of ${name}`} className={GRID}>
              {albumList.map((album) => (
                <li key={album.id}>
                  <AlbumCard album={album} showArtist />
                </li>
              ))}
            </ul>
            <InfiniteScrollTrigger {...albums} />
          </>
        )}
      </section>
    </main>
  )
}

/**
 * Plays every track of the genre, in the order of the library or, with shuffle on, from a random one: the music
 * starts with the first page and the others join the queue meanwhile. While those play, it pauses and resumes them.
 */
function PlayGenreButton({ name, disabled }: { name: string; disabled: boolean }) {
  const origin = genreOrigin(name)
  const isCurrent = usePlayer((state) => state.origin === origin && state.index >= 0)
  const playing = usePlayer((state) => state.playing) && isCurrent
  const [loading, setLoading] = useState(false)

  async function play() {
    setLoading(true)
    try {
      await playGenre(name)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      type="button"
      onClick={() => (isCurrent ? togglePlay() : void play())}
      // Loading goes on while the music plays (the pages after the first): Pause works meanwhile.
      disabled={disabled || (loading && !isCurrent)}
      className="inline-flex items-center gap-2 rounded-full bg-violet-600 py-2 pr-5 pl-4 font-medium text-white hover:bg-violet-500 disabled:opacity-50"
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
      {playing ? 'Pause' : 'Play'}
    </button>
  )
}
