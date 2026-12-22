import { afterEach, describe, expect, it } from 'bun:test'
import { resolveSignupRecipients } from '@/lib/signup/recipients'
import { DIRECTOR_INBOX, isOfferLive } from './config'
import { planRecipients, sanitizeUtmTags } from './plan'

const LIVE = {
  storefrontEmail: 'dallas@kawaius.com',
  schoolEmail: 'kawaimusicschool@kawaius.com',
  schoolContactEmail: 'ahakimi@kawaius.com',
  testInbox: null,
}

describe('planRecipients', () => {
  const savedCc = process.env.LEAD_NOTIFY_CC_EMAIL
  afterEach(() => {
    if (savedCc === undefined) delete process.env.LEAD_NOTIFY_CC_EMAIL
    else process.env.LEAD_NOTIFY_CC_EMAIL = savedCc
  })

  it('always routes live leads to the director and the Dallas store inbox', () => {
    delete process.env.LEAD_NOTIFY_CC_EMAIL
    const { to, cc } = resolveSignupRecipients(planRecipients(LIVE))
    expect(to).toContain('ahakimi@kawaius.com')
    expect(to).toContain('dallas@kawaius.com')
    expect(to).toContain('kawaimusicschool@kawaius.com')
    // Deduped: Azin is both the fixed inbox and the CMS contact email.
    expect(to.filter((a) => a === 'ahakimi@kawaius.com')).toHaveLength(1)
    expect(cc).toEqual(['contact@kawaius.com'])
  })

  it('still reaches the director when the CMS has no school emails', () => {
    const { to } = resolveSignupRecipients(
      planRecipients({ ...LIVE, schoolEmail: null, schoolContactEmail: null }),
    )
    expect(to).toEqual([DIRECTOR_INBOX, 'dallas@kawaius.com'])
  })

  it('replaces every recipient and drops the CC under the test inbox', () => {
    const { to, cc } = resolveSignupRecipients(planRecipients({ ...LIVE, testInbox: ' qa@example.com ' }))
    expect(to).toEqual(['qa@example.com'])
    expect(cc).toEqual([])
  })
})

describe('sanitizeUtmTags', () => {
  it('keeps plain utm slugs, dedupes, and drops everything else', () => {
    expect(
      sanitizeUtmTags([
        'utm-source-facebook',
        'utm-source-facebook',
        'utm-last-campaign-unwrap-joy',
        'UTM-SOURCE-X',
        'utm-source-<script>',
        'vip',
        42,
        null,
      ]),
    ).toEqual(['utm-source-facebook', 'utm-last-campaign-unwrap-joy'])
  })

  it('returns [] for non-arrays and caps the count', () => {
    expect(sanitizeUtmTags('utm-source-x')).toEqual([])
    expect(sanitizeUtmTags(undefined)).toEqual([])
    const many = Array.from({ length: 30 }, (_, i) => `utm-source-s${i}`)
    expect(sanitizeUtmTags(many)).toHaveLength(12)
  })
})

describe('isOfferLive', () => {
  it('is live through the end of January 6, 2027, Central time', () => {
    // 23:59 CST on Jan 6 = 05:59 UTC on Jan 7.
    expect(isOfferLive(new Date('2027-01-07T05:59:59Z'))).toBe(true)
    expect(isOfferLive(new Date('2026-12-22T18:00:00Z'))).toBe(true)
  })

  it('has ended from midnight January 7, Central time', () => {
    expect(isOfferLive(new Date('2027-01-07T06:00:00Z'))).toBe(false)
    expect(isOfferLive(new Date('2027-02-01T00:00:00Z'))).toBe(false)
  })
})
