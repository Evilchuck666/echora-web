import { GenreCard } from '../components/LibraryCards'
import { QueryError } from '../components/QueryError'
import { Spinner } from '../components/Spinner'
import { plural } from '../library/format'
import { useGenres } from '../library/queries'

/** Every genre of the library, by name, as its tracks' tags name them: each opens its artists and albums. */
export function GenresPage() {
  const genres = useGenres()
  const members = genres.data?.member ?? []

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-6">
      <div className="mb-6">
        <h1 className="text-3xl font-semibold tracking-tight">Genres</h1>
        <p className="mt-1 text-sm text-neutral-400">{genres.data ? plural(genres.data.totalItems ?? members.length, 'genre') : ' '}</p>
      </div>

      {genres.isPending ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : genres.isLoadingError ? (
        <QueryError error={genres.error} retry={genres.refetch} />
      ) : members.length === 0 ? (
        <p className="py-12 text-center text-neutral-400">No genres: the tracks of the library have no genre tags.</p>
      ) : (
        <ul aria-label="Genres" className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
          {members.map((genre) => (
            <li key={genre.name}>
              <GenreCard genre={genre} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
