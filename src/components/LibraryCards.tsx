import { Link } from 'react-router'
import { plural } from '../library/format'
import { albumIri, fetchAllTracks, genrePath } from '../library/queries'
import { QueueMenu } from '../player/QueueMenu'
import { ArtistImage } from './ArtistImage'
import { FavoriteButton } from './FavoriteButton'
import { ON_HOVER } from './TrackItem'
import { Cover } from './Cover'
import { CoverMosaic } from './CoverMosaic'

// Typed by the fields they show, so artists and albums from the lists and from the search both fit.

interface ArtistSummary {
  id?: string
  name?: string
  coverUrl?: string | null
  favorite?: boolean
}

interface AlbumSummary {
  id?: string
  title?: string
  year?: number | null
  coverUrl?: string | null
  favorite?: boolean
  artist?: { name?: string }
}

/**
 * An artist's round thumbnail and name, linking to the artist, and a heart over the thumbnail: shown on hover or
 * focus (and on touch screens), and while the artist is a favorite.
 */
export function ArtistCard({ artist }: { artist: ArtistSummary }) {
  const name = artist.name ?? 'Unknown artist'

  return (
    <div className="group relative text-center">
      <Link to={`/artists/${artist.id}`} className="block">
        <ArtistImage url={artist.coverUrl} name={name} className="w-full text-5xl group-hover:opacity-80" />
        <p className="mt-2 truncate font-medium group-hover:text-violet-300" title={name}>
          {name}
        </p>
      </Link>
      {/* A layer the size of the (square) thumbnail, letting clicks through to it: the heart inside the circle's
          bottom-right edge, as on the album cards. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
        <FavoriteButton
          kind="artist"
          id={artist.id}
          favorite={artist.favorite}
          name={name}
          className={`pointer-events-auto absolute right-[6%] bottom-[6%] h-8 w-8 rounded-full bg-neutral-950/80 ${ON_HOVER} aria-pressed:opacity-100`}
          iconClassName="h-4.5 w-4.5"
        />
      </div>
    </div>
  )
}

/**
 * An album's cover, title and year, linking to the album; with its artist too where albums of several are mixed.
 * Over the cover, a "⋯" menu that queues the whole album (top) and a heart (bottom).
 */
export function AlbumCard({ album, showArtist = false }: { album: AlbumSummary; showArtist?: boolean }) {
  const title = album.title ?? 'Unknown album'
  const year = album.year ?? 'Unknown year'
  const id = album.id

  return (
    <div className="group relative">
      <Link to={`/albums/${id}`} className="block">
        <Cover url={album.coverUrl} alt={`Cover of ${title}`} className="w-full rounded-md group-hover:opacity-80" />
        <p className="mt-2 truncate font-medium group-hover:text-violet-300" title={title}>
          {title}
        </p>
        <p className="truncate text-sm text-neutral-400">{showArtist ? `${album.artist?.name ?? 'Unknown artist'} · ${year}` : year}</p>
      </Link>
      {id && (
        // A layer the size of the (square) cover, letting clicks through to it: "⋯" in its top-right corner, the
        // heart in its bottom-right one (kept in view while the album is a favorite).
        <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
          <QueueMenu
            name={title}
            tracks={() => fetchAllTracks({ album: albumIri(id) })}
            className={`pointer-events-auto absolute top-2 right-2 rounded-full bg-neutral-950/80 ${ON_HOVER} has-aria-expanded:opacity-100`}
          />
          <FavoriteButton
            kind="album"
            id={id}
            favorite={album.favorite}
            name={title}
            className={`pointer-events-auto absolute right-2 bottom-2 h-8 w-8 rounded-full bg-neutral-950/80 ${ON_HOVER} aria-pressed:opacity-100`}
            iconClassName="h-4.5 w-4.5"
          />
        </div>
      )}
    </div>
  )
}

interface GenreSummary {
  name?: string
  artistCount?: number
  albumCount?: number
  covers?: string[]
}

/** A genre: a mosaic of covers of its albums, its name and how many artists and albums it has, linking to it. */
export function GenreCard({ genre }: { genre: GenreSummary }) {
  const name = genre.name ?? ''

  return (
    <Link to={genrePath(name)} className="group block">
      <CoverMosaic covers={genre.covers ?? []} className="w-full group-hover:opacity-80" />
      <p className="mt-2 truncate font-medium group-hover:text-violet-300" title={name}>
        {name}
      </p>
      <p className="truncate text-sm text-neutral-400">
        {plural(genre.artistCount ?? 0, 'artist')} · {plural(genre.albumCount ?? 0, 'album')}
      </p>
    </Link>
  )
}
