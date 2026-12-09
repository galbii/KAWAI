import type {
  SaleBadge,
  SaleChecklist,
  SaleContent,
  SaleLockup,
  SalePromo,
  SaleStore,
} from '@/components/sale-template'
import { LOCATION_TOKEN } from '@/components/sale-template/store'
import { OFFER_CHIPS } from '@/lib/fall-promo/tokens'
import { coda, CTA_LEAD_IN, PROGRAM_END } from '@/app/(frontend)/fall-financing/_components/campaign'
import { heroSlides } from '@/app/(frontend)/fall-financing/_components/slides'
import { REQUEST_LABEL, VISIT_LABEL } from './labels'
import { holidayFinancing } from './financing'

export { REQUEST_LABEL, VISIT_LABEL }

/**
 * The store holiday landing page (kawai-holiday-financing-landing, Chance,
 * Nov 17, 2026), mapped into the store sale template.
 *
 * Two kinds of words live here, kept apart on purpose:
 *
 * 1. Store-only marketing headlines — the five holiday lockups from Chance's
 *    comps (`HEADLINES`). They are this page's own, so the national
 *    /fall-financing page (which reads campaign.ts / slides.ts directly) does
 *    not change. Spellings are the corrected ones: the source art read "Some
 *    gift get unwrapped" and "Make your soundrack for the"; the page says
 *    "Some gifts get unwrapped" and "Make your soundtrack for the".
 * 2. Everything else — every offer heading, standfirst, rate, term, dealer
 *    note and disclosure — is imported from the national copy files
 *    (`campaign.ts`, `slides.ts`, `money.ts`) and never retyped, so legal copy
 *    cannot drift. The store pages run on kawaius.com only, so this is the US
 *    set: the copy differs by site, never by store.
 *    Two exceptions, both this page's own and both leaving /fall-financing
 *    unchanged:
 *    - The financing promo (v2 edits, Chance, Nov 20, 2026) is the one line
 *      "0% financing on every product" (Dec 2, 2026; was "every model") from `./financing.ts`, with no lender,
 *      term or example fine print. It replaced this page's 36-month terms
 *      (Nov 19) on Chance's call.
 *    - The close's line (same edits) names the showroom: "Contact our
 *      showroom at <Location> for pricing and inventory." in place of the
 *      national CTA_LEAD_IN, then the rest of the national coda line.
 *
 * No holiday headline is ever put on the financing promo.
 *
 * kawai-holiday-sale-rep-edits v1 (the store reps via Chance, relayed by
 * Marcy, Nov 23, 2026). The pre-edit page is kept as a backup at
 * /store/<slug>/holiday-sale-eventv1 (../holiday-sale-eventv1). On this page:
 * - Removed: the three-card offer strip (SH-9 Bundle / Financing Options /
 *   Instant Rebates) and its intro, the "This one gets Played" banner, the
 *   SH-9 Bundle spread, the ES Series rebate spread, the Skoove / Piano
 *   Marvel lessons spread, the "Give them a Sound" photo strip and the "Make
 *   your soundtrack for the Holidays" banner.
 * - Added: the factory-boxed checklist (`FACTORY_BOXED`), the reps' words
 *   exactly, after the location band and before the financing spread.
 * - The financing spread's note was the reps' shared showroom line; since
 *   kawai-store-contact-banner v1 (Nov 24, 2026) it is "Contact the store"
 *   plus that store's own name, address and phone from its storefront record.
 * - Kept: hero, location band, exclusive-offers line, close, CTAs.
 */

/**
 * Chance's holiday headline set (comps, Nov 17, 2026), corrected spellings.
 *
 * v4 (Chance, #qa / card thread 1572326447140438136, 10:28 AM PT Nov 19,
 * 2026): "I don't like instrumental to holiday do instrumental to the
 * holidays". The close lockup now reads "Instrumental to the Holidays". The
 * brand tagline "Instrumental to Life" (TAGLINE) is unchanged.
 */
export const HEADLINES = {
  // v2 edits (Chance, voice 4:44–4:46 PM PT Nov 20, 2026, from Alexis's
  // email): the hero reads "Factory direct, Factory fresh." The second
  // "Factory" is the red script word; read in order it is the header as written.
  hero: { lead: 'Factory direct,', script: 'Factory', tail: 'fresh.', layout: 'stack' },
  // v1 rep edits (Nov 23, 2026): the Played, Soundtrack and Sound lockups
  // left this page with their banners; they live on in the backup.
  instrumental: { kicker: 'Instrumental to the', script: 'Holidays', layout: 'stack' },
} as const satisfies Record<string, SaleLockup>

/**
 * The sale event. v3 added it (Chance, #qa / card thread 1572326447140438136,
 * 9:35 AM PT Nov 19, 2026); v5 moves its end date (same thread, 12:19 PM PT
 * Nov 19, 2026): "the dates should be to the 31st of december across site,
 * creatives, and meta copy sheet."
 *
 * The sale event now ends on the same day as the financing program, so both
 * lines are built from PROGRAM_END ("December 31, 2026", campaign.ts) rather
 * than retyped: the hero, the close and every offer spread can only ever show
 * one end date. Nothing here changes or restates a financing term; each
 * offer's own term, range and disclosure stay exactly as campaign.ts has them.
 */
export const SALE_EVENT = {
  label: 'Sale Event',
  offers: `Exclusive offers until ${PROGRAM_END}`,
  ends: `Sale event ends ${PROGRAM_END}.`,
} as const

/**
 * The hero badge (v4). Chance, same thread, 10:28 AM PT Nov 19, 2026: "Can we
 * redo the hero, too many words ... something cleaner for the graphics like
 * Limited Time “offer”". His words: "Limited Time" in sans caps, "Offer" as the
 * script word. A label, not an offer claim: the offers and their own terms
 * are the spreads below.
 */
export const HERO_BADGE = { lead: 'Limited Time', script: 'Offer' } as const satisfies SaleBadge

/**
 * The small eyebrow over the showroom name in the location band. Chance,
 * Nov 19, 2026: "update the landing page to say factory direct somewhere for
 * pianos (just subtle)". The v3 hero sub-line's wording, set as a label in
 * the band under the hero rather than back in the hero (v4: "too many words").
 */
export const FACTORY_DIRECT = 'Factory-direct Kawai Pianos'

/**
 * The hero announcement band (kawai-store-clearance-banner, client request
 * via Chance, Dec 2, 2026): "Please immediately add the following messages to
 * the landing pages below; "Factory demand immediate clearance" / "0%
 * financing on every products"". The clearance line is VERBATIM on the
 * user's call: do not correct it. The financing line drops the client's "s"
 * ("every product"), also on the user's call (Dec 2, 2026). The financing line is holidayFinancing's
 * heading, so the band and the financing spread can never disagree.
 */
export const CLEARANCE_LINE = 'Factory demand immediate clearance'
export const FINANCING_LINE = holidayFinancing.heading
export const STORE_ANNOUNCEMENT = [CLEARANCE_LINE, FINANCING_LINE] as const

/** The brand line under the wordmark. */
export const TAGLINE = 'Instrumental to Life'

/**
 * Store-page photography. Real Kawai photographs already served on
 * kawaius.com under /images. The signature-series frames carry a burned-in
 * "Cabinet finish and bench style vary based on market region." caption at
 * the bottom right; the crops (object-position here, frame ratios in the
 * template) keep it out of view rather than editing the photograph.
 */
const ART = {
  heroRoom: {
    src: '/images/signature/pianos/gl-10/gl-10-detail.webp',
    alt: 'A black Kawai grand piano and bench in a bright white room with French doors',
    position: '20% center',
  },
  heroHands: {
    src: '/images/signature/pianos/gl-10/gl-10-hero.jpeg',
    alt: "A pianist's hands on the keys of a black Kawai grand piano",
  },
} as const

const financingSlide = heroSlides.find((s) => s.id === 'financing')

const SECTION_IDS = {
  factoryBoxed: 'factory-boxed',
  financing: 'financing',
} as const

/**
 * The reps' new section (v1 rep edits, Nov 23, 2026), word for word,
 * punctuation included: the headline and three check bullets. It sits after
 * the location band and before the financing spread.
 */
export const FACTORY_BOXED: SaleChecklist = {
  id: SECTION_IDS.factoryBoxed,
  // kawai-store-clearance-banner fix 2 (Chance, Dec 2, 2026): the client's
  // clearance line, verbatim, as a small line over the reps' headline. The
  // reps' heading and bullets are unchanged.
  eyebrow: CLEARANCE_LINE,
  heading: 'Brand-new, factory-boxed Kawai grand, upright and digital pianos, with exceptional year-end opportunities',
  items: ['Brand-new, factory-boxed instruments', 'Grand, upright, and digital pianos.', 'Kawai Factory Warranty.'],
}

/**
 * v1 rep edits (Nov 23, 2026): the financing spread is the one offer spread
 * left. The SH-9 bundle, ES rebate and lessons spreads, and the holiday
 * moments between them, were removed at the reps' request.
 */
const promos: SalePromo[] = [
  {
    id: SECTION_IDS.financing,
    eyebrow: OFFER_CHIPS.financing,
    // v2 edits (Chance, Nov 20, 2026): one line, no lender/term fine print.
    heading: { kind: 'text', text: holidayFinancing.heading },
    ...(financingSlide
      ? { image: { src: financingSlide.image, alt: financingSlide.imageAlt } }
      : {}),
    // kawai-store-contact-banner v1 (Nov 24, 2026): "Contact the store", then
    // the store's own name, address and phone from its storefront record.
    storeContact: { lead: holidayFinancing.contactLead },
    cta: true,
    fineprint: [],
  },
]

/**
 * The close's line (v2 edits, Chance, Nov 20, 2026): "Contact our showroom at
 * <Location> for pricing and inventory." in place of the national lead-in
 * ("Contact a dealer near you for pricing and inventory."), then the rest of
 * the national coda line, unchanged. `{location}` is filled per store by the
 * template (see `saleStoreFor`). CTA_LEAD_IN itself is not edited.
 */
const CODA_REST = coda.body.startsWith(CTA_LEAD_IN) ? coda.body.slice(CTA_LEAD_IN.length).trim() : ''
export const SHOWROOM_LEAD_IN = `Contact our showroom at ${LOCATION_TOKEN} for pricing and inventory.`
export const CLOSE_BODY = [SHOWROOM_LEAD_IN, CODA_REST].filter(Boolean).join(' ')

/**
 * The line above Request Inventory / Call Now on every store's holiday page
 * (kawai-store-contact-banner v2, Chance, Nov 24, 2026), in place of the
 * national "Contact a dealer near you for pricing and inventory.".
 */
export const STORE_CTA_LEAD_IN = 'Contact the store for pricing and inventory.'

/**
 * The store for the template. kawai-store-contact-banner v1 (Chance, Nov 24,
 * 2026): the place name comes from the storefront record (toSaleStore:
 * locationName, else the showroom name), no longer pinned from the store-inbox
 * map. The inbox map still routes leads; it names nothing on the page.
 */
export function saleStoreFor(store: SaleStore): SaleStore {
  return store
}

/**
 * The page's meta description. v1 rep edits: the national opener (which named
 * the removed rebates and headphones) is gone with the offer index, so the
 * description is the reps' new headline, not new copy.
 */
export const META_DESCRIPTION = FACTORY_BOXED.heading

export const fallFinancingSale: SaleContent = {
  hero: {
    // v4, fewer words: badge → headline → one support line → the CTA pair.
    // The v3 sub-line ("Factory-direct Kawai Pianos / ready for their first
    // carol"), the separate "Sale Event" pill and the second date line under
    // the buttons are gone. The sale-event date stays as the one support line;
    // financing and the other offers keep their own dates in their spreads.
    // kawai-store-clearance-banner (Dec 2, 2026): the client's two lines in a
    // slim strip at the very top of the hero (fix 2: cleaner, more discreet).
    // Same task, Chance, Dec 2, 2026: "can we remove the limited time offer".
    // The hero's "Limited Time Offer" badge band is gone; the announcement
    // band is the hero's only strip. Fix 2 drops the close's eyebrow too;
    // HERO_BADGE stays exported for the tests and the v1 history only.
    announcement: STORE_ANNOUNCEMENT,
    lockup: HEADLINES.hero,
    support: SALE_EVENT.offers,
    image: ART.heroRoom,
    inset: ART.heroHands,
  },
  // v1 rep edits: the three-card offer strip is removed, and its intro with
  // it (a wayfinding line with nothing left to point at). The index's lead-in
  // and Request Inventory / Call Now pair stay, under the new checklist.
  intro: '',
  highlights: [],
  checklist: FACTORY_BOXED,
  locationEyebrow: FACTORY_DIRECT,
  promos,
  moments: [],
  // The close leads with the sale event too. v5: the sale event and the
  // offers now end on the same day (PROGRAM_END), so the close's red band and
  // the hero's support line carry the same date as every spread's own terms.
  // coda.heading ("Offers end December 31, 2026") stays off the close so the
  // band does not repeat itself. The body is the per-store showroom line.
  // v4: the close opens on a red band with the badge words and the sale's
  // end line, so it does not repeat the hero's line word for word.
  // kawai-store-clearance-banner fix 2 (Chance, Dec 2, 2026): the close's
  // "Limited Time Offer" eyebrow is gone too, so the phrase is nowhere on the
  // page. The red band carries the sale's end line alone.
  close: {
    heading: SALE_EVENT.ends,
    body: CLOSE_BODY,
    lockup: HEADLINES.instrumental,
  },
  // The exact label already used by the showroom CTAs (src/components/ui/showroom-cta.tsx).
  callLabel: 'Call Now',
  // kawai-store-contact-banner v2 (Chance, Nov 24, 2026): "contact the store",
  // not "a dealer". The national CTA_LEAD_IN (/fall-financing) is not edited.
  // kawai-store-clearance-banner fix 4 (Mori, Kawai, via Chance, Dec 2,
  // 2026): "please remove "request inventory"". No requestLabel, so no Request
  // Inventory button anywhere on this page; Call Now (the store's tel: link)
  // is the one action. The lead form (StoreLeadProvider) stays mounted by
  // page.tsx but nothing opens it. REQUEST_LABEL is still exported for the
  // national page, the v1 backup and the lead plumbing.
  // kawai-holiday-sale-visit-modal v2 (Chance, Dec 9, 2026): the close's
  // Schedule Visit (Calendly) link is removed and "Schedule a Visit" in its
  // place opens that lead form, with visit wording (lead.ts). Close only:
  // Request Inventory stays off and Call Now stays.
  cta: { leadIn: STORE_CTA_LEAD_IN, visitLabel: VISIT_LABEL },
  tagline: TAGLINE,
}
