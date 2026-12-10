import { useEffect, useRef } from 'react'
import { ExternalLink } from '../components/Link'
import { QueryError } from '../components/QueryError'
import { Spinner } from '../components/Spinner'
import { useLyrics, type SyncedLine } from '../library/queries'
import { seek } from './engine'
import { currentLine } from './synced-lyrics'
import { usePlayer, type PlayerTrack } from './store'

/** After the user scrolls the lyrics, they stay where the user put them this long before following the music again. */
const FOLLOW_AGAIN_AFTER_MS = 4000

interface LyricsTextProps {
  track: Pick<PlayerTrack, 'id' | 'hasLyrics' | 'instrumental'>
  /**
   * The track is the one playing (the lyrics panel): synchronized lyrics show the line being sung and follow it,
   * and a line clicked plays from there. Otherwise (a track read without playing it), only the words.
   */
  follow?: boolean
}

/**
 * The lyrics of a track as they load: a spinner, an error with a retry, "no lyrics" (or "instrumental"), or the
 * lyrics. Lists already say whether a track has lyrics: a track without them isn't asked for. Lyrics from LRCLIB are
 * credited to it.
 */
export function LyricsText({ track, follow = false }: LyricsTextProps) {
  const lyrics = useLyrics(track.hasLyrics === false ? undefined : track.id)

  if (track.hasLyrics === false || lyrics.data === null) {
    return <p className="py-8 text-center text-neutral-400">{track.instrumental ? 'Instrumental: this track has no lyrics.' : 'This track has no lyrics.'}</p>
  }
  if (lyrics.isLoadingError) {
    return <QueryError error={lyrics.error} retry={lyrics.refetch} />
  }
  if (lyrics.data === undefined) {
    return (
      <div className="flex justify-center py-8">
        <Spinner />
      </div>
    )
  }
  return (
    <>
      {follow && lyrics.data.synced ? (
        <SyncedLyrics lines={lyrics.data.synced} />
      ) : (
        <p className="leading-relaxed whitespace-pre-line text-neutral-200">{lyrics.data.text}</p>
      )}
      {lyrics.data.source === 'lrclib' && (
        <p className="mt-6 text-xs text-neutral-500">
          Lyrics from{' '}
          <ExternalLink href="https://lrclib.net" className="underline hover:text-neutral-300">
            LRCLIB
          </ExternalLink>
        </p>
      )}
    </>
  )
}

/**
 * Synchronized lyrics: the line being sung stands out and is kept in view (unless the user just scrolled), and each
 * line is a button that plays the track from it. An empty line (a pause in the singing) is a gap.
 */
function SyncedLyrics({ lines }: { lines: SyncedLine[] }) {
  const current = currentLine(lines, usePlayer((state) => state.currentTime))
  const list = useRef<HTMLOListElement>(null)
  const scrolledAt = useRef(0)

  useEffect(() => {
    const line = list.current?.children[current] as HTMLElement | undefined
    const scroller = line && scrollParent(line)
    if (!line || !scroller || Date.now() - scrolledAt.current < FOLLOW_AGAIN_AFTER_MS) {
      return
    }
    // A third of the way down, so the next lines show.
    const top = scroller.scrollTop + line.getBoundingClientRect().top - scroller.getBoundingClientRect().top - scroller.clientHeight / 3
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  }, [current])

  const userScrolled = () => {
    scrolledAt.current = Date.now()
  }

  return (
    <ol aria-label="Synchronized lyrics" ref={list} onWheel={userScrolled} onTouchMove={userScrolled} className="flex flex-col">
      {lines.map((line, index) =>
        line.text ? (
          <li key={index}>
            <button
              type="button"
              onClick={() => seek(line.time)}
              aria-current={index === current ? 'true' : undefined}
              className={`w-full rounded px-1 py-1 text-left leading-relaxed transition-colors hover:bg-neutral-800/60 ${
                index === current ? 'text-white' : index < current ? 'text-neutral-500' : 'text-neutral-300'
              }`}
            >
              {line.text}
            </button>
          </li>
        ) : (
          <li key={index} aria-hidden="true" className="h-4" />
        ),
      )}
    </ol>
  )
}

/** The element that scrolls the lyrics: the panel's body. */
function scrollParent(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    const { overflowY } = getComputedStyle(parent)
    if ((overflowY === 'auto' || overflowY === 'scroll') && parent.scrollHeight > parent.clientHeight) {
      return parent
    }
  }
  return null
}
