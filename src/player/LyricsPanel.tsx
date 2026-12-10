import { LyricsText } from './LyricsText'
import { PlayerPanel } from './PlayerPanel'
import type { PlayerTrack } from './store'

export const LYRICS_PANEL_ID = 'lyrics-panel'

interface LyricsPanelProps {
  track: PlayerTrack
  onClose: () => void
  /** A section of the column at the right of the page (see usePanels). */
  docked?: boolean
  /** Floating, with the queue panel open too: sit to its left. */
  beside?: boolean
}

/**
 * The lyrics of the track that is playing. It follows the player: the next track brings its own, or says it has none;
 * synchronized lyrics show the line being sung, and a line clicked plays from there.
 */
export function LyricsPanel({ track, onClose, docked, beside }: LyricsPanelProps) {
  return (
    <PlayerPanel id={LYRICS_PANEL_ID} label="Lyrics" title={track.title} subtitle={track.artist?.name} onClose={onClose} docked={docked} beside={beside}>
      {/* A new track starts at the top of its lyrics. */}
      <div key={track.id} className="flex-1 overflow-y-auto px-4 py-4">
        <LyricsText track={track} follow />
      </div>
    </PlayerPanel>
  )
}
