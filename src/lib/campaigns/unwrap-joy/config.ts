import type { SignupCoreConfig, SignupQuestion } from '@/lib/signup/types'

/**
 * "Unwrap the Joy of Music" — Kawai Music School Dallas new-student offer
 * (kawai-unwrap-joy-music, Dec 22, 2026). Replaces the Dec 2025 "The Gift of
 * Music" page, whose enroll endpoint had been deleted.
 *
 * Everything the page, the server action, the sitemap and the tests need lives
 * here, in one pure module (no `server-only`, no Payload), so the copy the page
 * promises and the copy the confirmation email repeats cannot drift apart.
 *
 * Copy rule for this campaign: state only what the client wrote. No prices,
 * trial length, seat counts or teacher claims until the client confirms them —
 * each place an answer would go is marked `// CLIENT TBD`.
 */

export const CAMPAIGN_SLUG = 'unwrap-the-joy-of-music'
export const CAMPAIGN_TITLE = 'Unwrap the Joy of Music'
export const STORE_SLUG = 'dallas'
export const PATH = `/store/${STORE_SLUG}/${CAMPAIGN_SLUG}`
/** Canonical is always the US apex: the page never calls getSite(), so it stays static. */
export const CANONICAL_URL = `https://kawaius.com${PATH}`

/**
 * The offer runs through end of day January 6, 2027, Central time.
 * January is CST (UTC−6), so midnight starting Jan 7 CT is 06:00 UTC.
 * CLIENT TBD: confirm "until January 6" means through end of day Jan 6 CT.
 */
export const OFFER_ENDS_AT = '2027-01-07T06:00:00Z'
export const OFFER_END_LABEL = 'January 6, 2027'
export const OFFER_END_SHORT = 'Jan 6'

export function isOfferLive(now: Date = new Date()): boolean {
  return now.getTime() < Date.parse(OFFER_ENDS_AT)
}

/**
 * The fixed director inbox. Every lead reaches the Dallas music school
 * director whatever the CMS school email is set to (precedent: the fixed
 * store-inbox map in holiday-sale-event/store-inbox.ts). Changing it is a deploy.
 */
export const DIRECTOR_INBOX = 'ahakimi@kawaius.com'

/**
 * The only tags a lead's Shopify customer gets. Kept to two on purpose (client
 * request, Dec 2026): ad attribution goes in the lead email, not Shopify tags.
 */
export const SHOPIFY_TAGS = ['unwrap-joy-2026', `store-${STORE_SLUG}`]

// CLIENT TBD: cello and guitar have no faculty in the CMS yet. The page lists
// the instruments only and makes no claim about who teaches them.
export const INSTRUMENTS = ['Piano', 'Voice', 'Violin', 'Cello', 'Guitar'] as const

/** One enrollment benefit, as the client wrote it, plus a short neutral gloss. */
export interface Benefit {
  title: string
  detail: string
}

/**
 * The client's six points, word for word as titles. The details add nothing
 * the client did not say.
 */
export const BENEFITS: Benefit[] = [
  {
    title: 'Piano · Voice · Violin · Cello · Guitar',
    detail: 'Lessons for new students at Kawai Music School Dallas.',
  },
  {
    // CLIENT TBD: trial lesson length.
    title: 'Free Trial Lesson',
    detail: 'Meet your teacher and try a lesson before you commit.',
  },
  {
    title: 'No Registration Fee',
    detail: 'The registration fee is waived for new students.',
  },
  {
    title: 'No Recital Fee',
    detail: 'The recital fee is waived for new students.',
  },
  {
    title: 'Opportunities to participate in Kawai Music School competitions',
    detail: 'Take your music to the stage.',
  },
  {
    // CLIENT TBD: student piano pricing terms. The page says "ask the showroom".
    title: 'Special piano purchase pricing exclusively for Kawai Music School students',
    detail: 'Ask the Kawai Dallas showroom for details.',
  },
]

/** The three incentives the hero leads with. */
export const HERO_INCENTIVES = ['Free Trial Lesson', 'No Registration Fee', 'No Recital Fee'] as const

const R2 = 'https://pub-0cc9ed269d544fd29fe51221f6744a6b.r2.dev/media'

/**
 * Photos from the Direction C ads.
 * - studio: src/lib/brand/images.ts `warmPianist`, 1500×1000.
 * - stage: Shigeru Kawai at the NICPC amateur edition, 3971×2978. The top ~28%
 *   is the competition's sponsor banner, which must never show: the page only
 *   ever renders it in a frame at least 2:1 wide, anchored to the bottom, which
 *   crops the top third away at every width (see StagePhoto).
 */
export const PHOTOS = {
  studio: {
    src: `${R2}/250829_0113-1.webp`,
    width: 1500,
    height: 1000,
    alt: 'A student plays a Kawai upright piano in a sunlit studio',
  },
  stage: {
    src: `${R2}/IMG_5464.png`,
    width: 3971,
    height: 2978,
    alt: 'A Shigeru Kawai concert grand on a recital stage',
  },
} as const

/** Always-present contact fields: name and email come with the schema. */
export const CORE: SignupCoreConfig = {
  // CLIENT TBD: which number parents should call (store vs school line) is a
  // page-level choice; the form itself always asks for a phone.
  collectPhone: true,
  requirePhone: true,
  collectZip: false,
  requireZip: false,
}

const opt = (label: string, value = label) => ({ label, value })

export const QUESTIONS: SignupQuestion[] = [
  {
    type: 'radio',
    name: 'lessonsFor',
    label: 'Who are the lessons for?',
    required: true,
    options: [opt('My child', 'child'), opt('Myself', 'self')],
  },
  {
    type: 'text',
    name: 'studentFirstName',
    label: "Student's first name",
    required: false,
    helpText: 'If the lessons are for your child.',
  },
  {
    type: 'select',
    name: 'studentAge',
    label: "Student's age",
    required: true,
    options: [
      opt('Under 7', 'under-7'),
      opt('7–12', '7-12'),
      opt('13–17', '13-17'),
      opt('Adult (18+)', 'adult'),
    ],
  },
  {
    type: 'radio',
    name: 'instrument',
    label: 'Instrument',
    required: true,
    options: [...INSTRUMENTS.map((i) => opt(i, i.toLowerCase())), opt('Not sure yet', 'not-sure')],
  },
  {
    type: 'select',
    name: 'experience',
    label: 'Experience',
    required: false,
    options: [
      opt('Brand new', 'new'),
      opt('Some lessons before', 'some'),
      opt('Several years', 'years'),
    ],
  },
  {
    type: 'select',
    name: 'preferredTime',
    label: 'Preferred lesson time',
    required: false,
    options: [
      opt('Weekday afternoons', 'weekday-afternoons'),
      opt('Weekday evenings', 'weekday-evenings'),
      opt('Weekends', 'weekends'),
      opt('Flexible', 'flexible'),
    ],
  },
  {
    type: 'textarea',
    name: 'notes',
    label: 'Anything we should know?',
    required: false,
  },
  {
    type: 'checkbox',
    name: 'newsOptIn',
    label: 'Email me Kawai Music School news and events',
    required: false,
  },
]
