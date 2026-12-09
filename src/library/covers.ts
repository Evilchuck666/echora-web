import { useCallback, useState } from 'react'
import { useAlbum } from './queries'

/**
 * A cover URL that renews itself. Covers are signed URLs that expire (at the end of the next day, UTC): a queue kept
 * from an earlier visit (saved-queue.ts), or a tab left open for days, still holds the old ones, which the API now
 * refuses. So the URL given is used until it fails to load; then, given the album's id, the album is asked for once
 * (shared with the album page's query: once per album, however many rows show it) and its current cover is used. A
 * cover that fails again, or an album without one, gives `null`: the caller shows its placeholder.
 *
 * Only on a failure, not from the URL's `_expiration`: images load lazily, so only the covers about to be seen cost
 * a request, and any other reason a URL stops working (the server's signing key changed) is covered too.
 */
export function useRenewingCover(albumId: string | undefined, url: string | null | undefined) {
  const [failed, setFailed] = useState<ReadonlySet<string>>(() => new Set())
  const renew = Boolean(albumId && url && failed.has(url))
  const album = useAlbum(albumId ?? '', { enabled: renew })
  const fresh = renew ? album.data?.coverUrl : undefined

  const src = url && !failed.has(url) ? url : fresh && !failed.has(fresh) ? fresh : null
  const onError = useCallback((failedUrl: string) => setFailed((previous) => new Set(previous).add(failedUrl)), [])
  return { src, onError }
}
