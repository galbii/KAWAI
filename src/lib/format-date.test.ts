import { describe, expect, it, afterEach } from 'bun:test'
import { formatDate, SITE_TIME_ZONE } from './utils'

const ORIGINAL_TZ = process.env.TZ

describe('formatDate', () => {
  afterEach(() => {
    process.env.TZ = ORIGINAL_TZ
  })

  it('uses the fixed site timezone', () => {
    expect(SITE_TIME_ZONE).toBe('America/Los_Angeles')
  })

  it('returns the Pacific date whatever the process timezone is', () => {
    // 2026-11-04T00:58Z = Nov 3, 4:58 pm Pacific (NICPC post)
    for (const tz of ['UTC', 'America/Los_Angeles', 'America/New_York', 'America/Toronto', 'Asia/Tokyo']) {
      process.env.TZ = tz
      expect(formatDate('2026-11-04T00:58:49.797Z')).toBe('November 3, 2026')
      expect(formatDate(new Date('2026-11-04T03:00:00Z'))).toBe('November 3, 2026')
      expect(formatDate('2026-09-19T00:28:00Z')).toBe('September 18, 2026')
      expect(formatDate('2026-10-22T18:00:00Z')).toBe('October 22, 2026')
    }
  })
})
