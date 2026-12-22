import type { RecipientInput } from '@/lib/signup/recipients'
import { DIRECTOR_INBOX } from './config'

/**
 * Who an "Unwrap the Joy of Music" enrollment request goes to.
 *
 * Live: the music school director (fixed), the Dallas store inbox (storefront
 * CMS), and whatever school addresses the music-school record carries, deduped
 * downstream by resolveSignupRecipients, which also adds the corporate CC.
 *
 * With LEAD_NOTIFY_TEST_INBOX set, the test inbox replaces every recipient and
 * the CC, so a QA submission never reaches a real person.
 *
 * Pure, so the routing is provable in a unit test without a network.
 */
export function planRecipients(input: {
  storefrontEmail: string | null | undefined
  schoolEmail: string | null | undefined
  schoolContactEmail: string | null | undefined
  testInbox: string | null | undefined
}): RecipientInput {
  const testInbox = input.testInbox?.trim()
  if (testInbox) {
    return {
      recipients: [testInbox],
      // A non-empty cc list replaces the corporate default; the resolver then
      // drops it because it duplicates a `to` address. Net: no CC at all.
      cc: [testInbox],
      includeStorefrontEmail: false,
      includeSchoolEmail: false,
      storefrontEmail: null,
      schoolEmail: null,
      rsmEmail: null,
    }
  }

  return {
    recipients: [DIRECTOR_INBOX, ...(input.schoolContactEmail ? [input.schoolContactEmail] : [])],
    cc: [],
    includeStorefrontEmail: true,
    includeSchoolEmail: true,
    storefrontEmail: input.storefrontEmail ?? null,
    schoolEmail: input.schoolEmail ?? null,
    rsmEmail: null,
  }
}

const UTM_TAG = /^utm-[a-z0-9-]{1,80}$/
const MAX_UTM_TAGS = 12

/**
 * The browser sends its UTM tags (from getAllUTMTags) with the submission.
 * They become Shopify tags and an email row, so anything that is not a plain
 * `utm-…` slug is dropped rather than trusted.
 */
export function sanitizeUtmTags(input: unknown): string[] {
  if (!Array.isArray(input)) return []
  const out: string[] = []
  for (const value of input) {
    if (typeof value !== 'string') continue
    const tag = value.trim()
    if (!UTM_TAG.test(tag) || out.includes(tag)) continue
    out.push(tag)
    if (out.length >= MAX_UTM_TAGS) break
  }
  return out
}
