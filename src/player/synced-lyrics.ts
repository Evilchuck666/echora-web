import type { SyncedLine } from '../library/queries'

/** The line being sung at `time` (seconds): the last one started, or -1 before the first. Lines come in order. */
export function currentLine(lines: SyncedLine[], time: number): number {
  let current = -1
  for (let i = 0; i < lines.length && lines[i].time <= time; i++) {
    current = i
  }
  return current
}
