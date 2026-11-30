import { setFavorite, useIsFavorite, type FavoriteKind } from '../library/favorites'
import { HeartFilledIcon, HeartIcon } from '../player/icons'

interface FavoriteButtonProps {
  kind: FavoriteKind
  id: string | undefined
  /** What the API said (`favorite`); a change made during the visit wins. */
  favorite: boolean | undefined
  /** The item's name, for the button's accessible name ("Favorite Killer") and the toast if it fails. */
  name: string
  className?: string
  iconClassName?: string
}

/** A heart that adds the item to the favorites, or removes it: a toggle button, pressed while it is one. */
export function FavoriteButton({ kind, id, favorite, name, className = '', iconClassName = 'h-5 w-5' }: FavoriteButtonProps) {
  const isFavorite = useIsFavorite(kind, id, favorite)

  if (!id) {
    return null
  }

  return (
    <button
      type="button"
      onClick={() => void setFavorite(kind, id, !isFavorite, name)}
      // A double click here doesn't reach the row around it (a double click on a track row plays it).
      onDoubleClick={(event) => event.stopPropagation()}
      aria-label={`Favorite ${name}`}
      aria-pressed={isFavorite}
      title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
      className={`flex items-center justify-center hover:text-white aria-pressed:text-violet-400 aria-pressed:hover:text-violet-300 ${isFavorite ? '' : 'text-neutral-400'} ${className}`}
    >
      {isFavorite ? <HeartFilledIcon className={iconClassName} /> : <HeartIcon className={iconClassName} />}
    </button>
  )
}
