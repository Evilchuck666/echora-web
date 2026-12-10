import { describe, expect, it } from 'vitest'
import { currentLine } from './synced-lyrics'

const lines = [
  { time: 1.5, text: 'First' },
  { time: 4, text: '' },
  { time: 6.25, text: 'Second' },
]

describe('the line being sung', () => {
  it('is none before the first line starts', () => {
    expect(currentLine(lines, 0)).toBe(-1)
    expect(currentLine(lines, 1.49)).toBe(-1)
  })

  it('is the last line started, a pause included, until the next one', () => {
    expect(currentLine(lines, 1.5)).toBe(0)
    expect(currentLine(lines, 5)).toBe(1)
    expect(currentLine(lines, 6.25)).toBe(2)
    expect(currentLine(lines, 600)).toBe(2)
  })

  it('is none without lines', () => {
    expect(currentLine([], 10)).toBe(-1)
  })
})
