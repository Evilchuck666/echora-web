import { useRenewingCover } from '../library/covers'

interface CoverProps {
  /** The album's signed `coverUrl`, used as is; `null` when the album has no cover. */
  url: string | null | undefined
  /**
   * The album's id: when the URL fails to load (it expired, e.g. in a queue kept from an earlier visit), the album is
   * asked for its current cover (see useRenewingCover). Without it, a failed cover shows the placeholder.
   */
  albumId?: string
  alt: string
  className?: string
}

/** An album cover, or a placeholder when there is none or it fails to load. */
export function Cover({ url, albumId, alt, className = '' }: CoverProps) {
  const { src, onError } = useRenewingCover(albumId, url)

  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex aspect-square items-center justify-center bg-neutral-800 text-neutral-600 ${className}`}
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-1/3 w-1/3" aria-hidden="true">
          <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6Z" />
        </svg>
      </div>
    )
  }

  return (
    <img
      // A new element for a new URL: the old one's failure doesn't carry over.
      key={src}
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => onError(src)}
      className={`aspect-square bg-neutral-800 object-cover ${className}`}
    />
  )
}
