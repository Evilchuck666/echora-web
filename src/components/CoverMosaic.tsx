import { Cover } from './Cover'

/**
 * Up to four album covers in a square (the `covers` of a playlist or a genre), or the one there is, or a
 * placeholder. Decorative: what it stands for is named next to it.
 */
export function CoverMosaic({ covers, className }: { covers: string[]; className: string }) {
  if (covers.length < 4) {
    return <Cover url={covers[0] ?? null} alt="" className={`rounded-lg ${className}`} />
  }
  return (
    <div aria-hidden="true" className={`grid aspect-square grid-cols-2 overflow-hidden rounded-lg ${className}`}>
      {covers.slice(0, 4).map((url) => (
        <Cover key={url} url={url} alt="" className="w-full" />
      ))}
    </div>
  )
}
