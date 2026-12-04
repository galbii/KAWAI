import { describe, expect, test } from 'bun:test'
import { formatClosureRange, upcomingClosures } from './holiday-closures'

const closures = [
  { startDate: '2026-12-31T18:00:00.000Z', endDate: '2027-01-01T18:00:00.000Z' },
  { label: 'Christmas', startDate: '2026-12-24T18:00:00.000Z', endDate: '2026-12-27T18:00:00.000Z' },
]

describe('formatClosureRange', () => {
  test('single day', () => expect(formatClosureRange('2026-12-24', '2026-12-24')).toBe('Dec 24'))
  test('same month', () => expect(formatClosureRange('2026-12-24', '2026-12-27')).toBe('Dec 24–27'))
  test('across months', () => expect(formatClosureRange('2026-12-31', '2027-01-01')).toBe('Dec 31 – Jan 1'))
})

describe('upcomingClosures', () => {
  test('shows both before the holidays, sorted', () => {
    expect(upcomingClosures(closures, new Date('2026-12-04T15:00:00Z'))).toEqual([
      { label: 'Christmas', dates: 'Dec 24–27' },
      { label: null, dates: 'Dec 31 – Jan 1' },
    ])
  })
  test('keeps a closure on its last day (Mountain time)', () => {
    // Dec 27, 11 pm Denver = Dec 28 06:00 UTC
    expect(upcomingClosures(closures, new Date('2026-12-28T06:00:00Z'))).toHaveLength(2)
  })
  test('drops a closure once it has passed', () => {
    expect(upcomingClosures(closures, new Date('2026-12-28T08:00:00Z'))).toEqual([
      { label: null, dates: 'Dec 31 – Jan 1' },
    ])
    expect(upcomingClosures(closures, new Date('2027-01-02T12:00:00Z'))).toEqual([])
  })
  test('missing end date = single day; bad data ignored', () => {
    expect(
      upcomingClosures([{ startDate: '2026-12-25T18:00:00.000Z' }, { startDate: null }], new Date('2026-12-01T00:00:00Z')),
    ).toEqual([{ label: null, dates: 'Dec 25' }])
    expect(upcomingClosures(null)).toEqual([])
  })
})
