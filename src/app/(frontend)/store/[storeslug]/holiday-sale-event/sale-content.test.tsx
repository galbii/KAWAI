import { readdirSync, readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { StoreContact } from '@/components/sale-template/StoreContact'
import { storeContactLines } from '@/components/sale-template/store'
import { describe, expect, it } from 'bun:test'
import { fillLocation, telHref, toSaleStore, LOCATION_TOKEN } from '@/components/sale-template/store'
import { lockupText } from '@/components/sale-template/Lockup'
import { SaleHero } from '@/components/sale-template/SaleHero'
import { SaleTemplate } from '@/components/sale-template/SaleTemplate'
import { SaleAnnouncement } from '@/components/sale-template/SaleAnnouncement'
import { LeadCampaignProvider } from '@/components/campaign-lead'
import {
  coda,
  financing,
  CTA_LABEL,
  CTA_LEAD_IN,
  FINANCING_RANGE,
  PROGRAM_END,
  TERMS_SENTENCE,
} from '@/app/(frontend)/fall-financing/_components/campaign'
import { leadCampaign } from '@/app/(frontend)/fall-financing/_components/lead-campaign'
import {
  fallFinancingSale as sale,
  saleStoreFor,
  CLOSE_BODY,
  FACTORY_BOXED,
  FACTORY_DIRECT,
  META_DESCRIPTION,
  HEADLINES,
  HERO_BADGE,
  CLEARANCE_LINE,
  FINANCING_LINE,
  STORE_ANNOUNCEMENT,
  REQUEST_LABEL,
  SALE_EVENT,
  STORE_CTA_LEAD_IN,
  TAGLINE,
  VISIT_LABEL,
} from './_content'
import { holidayFinancing } from './financing'
import { HOLIDAY_STORES } from './store-inbox'
import { HOLIDAY_STOREFRONT_FIXTURES } from './holiday-emails.fixtures'
import { storeLeadCampaign } from './lead'
import { RETIRED_STORE_SALE_PATH, STORE_SALE_PATH } from './sale-path'

describe('store holiday-sale-event: the holiday headlines are the approved set', () => {
  // Chance's comps, Nov 17, 2026, with the two source-art typos corrected.
  it('sets the hero to "Factory direct, Factory fresh." (v2 edits, Chance, Nov 20, 2026)', () => {
    expect(lockupText(sale.hero.lockup)).toBe('Factory direct, Factory fresh.')
    expect(JSON.stringify(sale)).not.toContain('Make the first note')
    expect(sale.hero.lockup).toEqual(HEADLINES.hero)
  })

  it('keeps the close lockup word for word (v1 rep edits: the three banner lockups are gone)', () => {
    expect(lockupText(HEADLINES.instrumental)).toBe('Instrumental to the Holidays')
    expect(sale.close.lockup).toEqual(HEADLINES.instrumental)
    expect(Object.keys(HEADLINES).sort()).toEqual(['hero', 'instrumental'])
  })

  it('sets one red script word per headline', () => {
    const scripts = [sale.hero.lockup, ...sale.moments.map((m) => m.lockup), sale.close.lockup].map((l) => l.script)
    expect(scripts.sort()).toEqual(['Factory', 'Holidays'])
  })

  it('never ships the source-art misspellings', () => {
    const all = JSON.stringify(sale)
    expect(all).not.toContain('Some gift get')
    expect(all).not.toContain('soundrack')
  })

  it('signs off with the brand line under the wordmark', () => {
    expect(sale.tagline).toBe('Instrumental to Life')
    expect(TAGLINE).toBe('Instrumental to Life')
  })
})

describe('store holiday-sale-event v1 rep edits: the named sections are removed', () => {
  // The store reps via Chance, relayed by Marcy, Nov 23, 2026.
  const all = JSON.stringify(sale)

  it('drops the three-card offer strip and its intro', () => {
    expect(sale.highlights).toEqual([])
    expect(sale.intro).toBe('')
    for (const label of ['SH-9 Bundle', 'Instant Rebates']) expect(all).not.toContain(label)
  })

  it('drops the SH-9, rebate and lessons spreads; financing is the one spread left', () => {
    expect(sale.promos.map((p) => p.id)).toEqual(['financing'])
    expect(all).not.toMatch(/SH-9|headphone/i)
    expect(all).not.toMatch(/Up to \$150|ES Series|rebate/i)
    expect(all).not.toMatch(/Skoove|Piano Marvel|Three months of lessons/i)
  })

  it('drops the Played, Sound and Soundtrack banners', () => {
    expect(sale.moments).toEqual([])
    for (const w of ['Some gifts get unwrapped', 'This one gets', 'Played', 'Give them a', 'Your holidays have photos', 'Make your soundtrack']) {
      expect(all).not.toContain(w)
    }
  })

  it('keeps the hero, location band, exclusive-offers line, close and CTAs', () => {
    expect(lockupText(sale.hero.lockup)).toBe('Factory direct, Factory fresh.')
    expect(sale.locationEyebrow).toBe('Factory-direct Kawai Pianos')
    expect(sale.hero.support).toBe('Exclusive offers until December 31, 2026')
    expect(lockupText(sale.close.lockup)).toBe('Instrumental to the Holidays')
    expect(sale.close.body).toBe(CLOSE_BODY)
    // fix 4 (Dec 2, 2026): "please remove "request inventory"".
    expect(sale.cta.requestLabel).toBeUndefined()
    expect(sale.callLabel).toBe('Call Now')
  })

  it('uses the reps\' new headline as the meta description, not the removed opener', () => {
    expect(META_DESCRIPTION).toBe(FACTORY_BOXED.heading)
    expect(META_DESCRIPTION).not.toMatch(/rebate|headphone|%/i)
    const page = readFileSync(new URL('./page.tsx', import.meta.url), 'utf8')
    expect(page).toMatch(/const description = META_DESCRIPTION/)
  })
})

describe('store holiday-sale-event v1 rep edits: the factory-boxed section', () => {
  it('carries the reps\' headline and check bullets word for word, punctuation included', () => {
    expect(sale.checklist).toEqual(FACTORY_BOXED)
    expect(FACTORY_BOXED.heading).toBe(
      'Brand-new, factory-boxed Kawai grand, upright and digital pianos, with exceptional year-end opportunities',
    )
    expect(FACTORY_BOXED.items).toEqual([
      'Brand-new, factory-boxed instruments',
      'Grand, upright, and digital pianos.',
      'Kawai Factory Warranty.',
    ])
  })

  it('renders after the location band and before the financing spread', () => {
    const dir = new URL('../../../../../components/sale-template/', import.meta.url)
    const tpl = readFileSync(new URL('SaleTemplate.tsx', dir), 'utf8')
    const promos = readFileSync(new URL('SalePromos.tsx', dir), 'utf8')
    expect(tpl.indexOf('<SaleLocationBar')).toBeLessThan(tpl.indexOf('<SalePromos'))
    expect(tpl).toMatch(/checklist=\{content\.checklist\}/)
    const body = promos.slice(promos.indexOf('export function SalePromos'))
    expect(body.indexOf('<Checklist checklist={checklist} />')).toBeGreaterThan(0)
    expect(body.indexOf('<Checklist checklist={checklist} />')).toBeLessThan(body.indexOf('<PromoSpread'))
  })

  it('stays out of the credit advertisement', () => {
    expect(JSON.stringify(sale.promos)).not.toMatch(/factory/i)
  })
})

describe('store holiday-sale-event: the credit advertisement stays with its disclosure', () => {
  const fin = sale.promos.find((p) => p.id === 'financing')

  it('heads the financing spread "0% financing on every product" (verbatim, Dec 2, 2026), with no Synchrony or term fine print (v2 edits)', () => {
    expect(fin?.heading).toEqual({ kind: 'text', text: '0% financing on every product' })
    expect(fin?.heading).toEqual({ kind: 'text', text: holidayFinancing.heading })
    expect(fin?.storeContact).toEqual({ lead: 'Contact the store' })
    expect(fin?.note).toBeUndefined()
    expect(fin?.fineprint).toEqual([])
    expect(JSON.stringify(fin)).not.toMatch(/synchrony|24[- ]month|24 months|36[- ]month|36 months/i)
  })

  // kawai-store-clearance-banner (Dec 2, 2026): the hero's announcement band
  // carries the client's "0% financing on every product" by request, so it is
  // the one deliberate exception and is not in the list below. It stays out of
  // the title and meta description (see the announcement tests).
  it('puts no rate figure in the hero (outside the announcement band), the intro, the highlights or the moments (metadata reuses hero + intro)', () => {
    const text = [
      lockupText(sale.hero.lockup),
      `${sale.hero.badge?.lead ?? ''} ${sale.hero.badge?.script ?? ''}`,
      sale.hero.support,
      sale.close.eyebrow ?? '',
      sale.close.heading,
      sale.intro,
      ...sale.highlights.map((h) => h.detail),
      ...sale.moments.map((m) => lockupText(m.lockup)),
      lockupText(sale.close.lockup),
    ]
    for (const t of text) expect(t).not.toMatch(/\d+(\.\d+)?%/)
  })

  it('never places a holiday moment directly before the credit advertisement', () => {
    for (const m of sale.moments) expect(m.before).not.toBe('financing')
    const ids = new Set(sale.promos.map((p) => p.id))
    for (const m of sale.moments) expect(ids.has(m.before)).toBe(true)
  })

  it('points every highlight at a promo the page renders', () => {
    const ids = new Set(sale.promos.map((p) => `#${p.id}`))
    for (const h of sale.highlights) expect(ids.has(h.href)).toBe(true)
  })
})

describe('toSaleStore', () => {
  const base = {
    locationName: 'Dallas',
    showroomInfo: { name: 'Kawai Piano Gallery Dallas', address: '601 W Plano Pkwy, Plano, TX 75075', phone: '(972) 379-2200' },
  }

  it('prefers Calendly for Schedule Visit, with the CMS label', () => {
    const s = toSaleStore({ ...base, calendlyUrl: 'https://calendly.com/x', showroomCtas: { scheduleText: 'Book a Tour' } }, 'dallas')
    expect(s.schedule).toEqual({ label: 'Book a Tour', href: 'https://calendly.com/x', external: true })
  })

  it('ignores the collection placeholder links and invents nothing', () => {
    const s = toSaleStore(
      { ...base, showroomCtas: { scheduleLink: '/contact/schedule-visit', directionsLink: 'https://maps.google.com/?q=Lake+St.+Louis+MO' } },
      'dallas',
    )
    expect(s.schedule).toBeNull()
    expect(s.directions?.href).toBe(`https://maps.google.com/?q=${encodeURIComponent(base.showroomInfo.address)}`)
  })

  it('falls back to the location name, like Grand Spring', () => {
    expect(toSaleStore({ locationName: 'Denver' }, 'denver').name).toBe('Denver')
    expect(toSaleStore({}, 'denver').phone).toBeNull()
  })
})

describe('store holiday-sale-event: route config', () => {
  // getSite() uses headers(), so this page cannot be ISR. A source assertion
  // is enough: importing page.tsx pulls in server-only modules.
  const src = readFileSync(new URL('./page.tsx', import.meta.url), 'utf8')

  it('is force-dynamic so getSite()/headers() is legal on next start', () => {
    expect(src).toMatch(/export const dynamic = 'force-dynamic'/)
    expect(src).not.toMatch(/export const revalidate/)
    expect(src).not.toMatch(/export async function generateStaticParams/)
  })
})

describe('store holiday-sale-event: isolated from the national page', () => {
  const dir = new URL('../../../../../components/sale-template/', import.meta.url)
  const templateSrc = readdirSync(dir)
    .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
    .map((f) => readFileSync(new URL(f, dir), 'utf8'))
    .join('\n')

  it('the template imports no national /fall-financing UI', () => {
    expect(templateSrc).not.toMatch(/app\/\(frontend\)\/fall-financing/)
  })

  it('the template holds none of the holiday words itself', () => {
    // Doc comments may quote the headlines; code may not.
    const code = templateSrc.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    for (const w of ['Make the first note', 'This one gets', 'soundtrack', 'Give them a', 'Instrumental to']) {
      expect(code).not.toContain(w)
    }
  })

  it('the national page does not render the sale template', () => {
    const national = readFileSync(new URL('../../../fall-financing/page.tsx', import.meta.url), 'utf8')
    expect(national).not.toMatch(/sale-template/)
  })
})

describe('store holiday-sale-event v2: the actions everywhere (Call Now only since fix 4)', () => {
  // Chance via Marcy, voice 8:17 AM PT Nov 19, 2026: primary "Request
  // Inventory", secondary "Call Now", easy to reach across the page.
  const templateDir = new URL('../../../../../components/sale-template/', import.meta.url)
  const read = (f: string) => readFileSync(new URL(f, templateDir), 'utf8')

  it('labels the actions with the approved words; Request Inventory removed (fix 4)', () => {
    expect(sale.cta.requestLabel).toBeUndefined()
    expect(REQUEST_LABEL).toBe('Request Inventory')
    expect(sale.callLabel).toBe('Call Now')
  })

  it('leads into the mid-page pair with "Contact the store" (v2), not the national line', () => {
    expect(sale.cta.leadIn).toBe('Contact the store for pricing and inventory.')
    expect(sale.cta.leadIn).toBe(STORE_CTA_LEAD_IN)
    expect(sale.cta.leadIn).not.toBe(CTA_LEAD_IN)
    expect(sale.cta.leadIn).not.toMatch(/dealer/i)
    expect(sale.cta.leadIn).not.toMatch(/\d+(\.\d+)?%/)
  })

  it('puts the pair in the financing spread, the one offer spread left (v1 rep edits)', () => {
    expect(sale.promos.filter((p) => p.cta).map((p) => p.id)).toEqual(['financing'])
  })

  it('renders the actions in the hero, location band, offer index, spreads, close and the phone bar', () => {
    expect(read('SaleHero.tsx')).toMatch(/<SaleCtaPair[^>]*placement="hero"/)
    expect(read('SaleLocationBar.tsx')).toMatch(/cta\.requestLabel && <SaleRequestButton[^>]*placement="location"/)
    expect(read('SalePromos.tsx')).toMatch(/<SaleCtaPair[^>]*placement="offers"/)
    // fix 5: the helper must live outside the 'use client' SaleCtas module, or
    // the server component SalePromos throws at runtime (every sale route 500s).
    expect(read('SalePromos.tsx')).toMatch(/import \{ hasSaleActions \} from '\.\/store'/)
    expect(read('SaleCtas.tsx')).not.toMatch(/export function hasSaleActions/)
    expect(read('store.ts')).not.toMatch(/^['"]use client['"]/)
    expect(read('SalePromos.tsx')).toMatch(/promo\.cta && hasSaleActions\(actions\) &&[\s\S]*<SaleCtaPair[^>]*placement=\{promo\.id\}/)
    expect(read('SaleClose.tsx')).toMatch(/<SaleCtaPair[^>]*placement="close"/)
    expect(read('SaleTemplate.tsx')).toMatch(/<SaleStickyCtas/)
  })

  it('keeps tel:, directions and Schedule Visit working', () => {
    expect(telHref({ phone: '(972) 379-2200' })).toBe('tel:9723792200')
    expect(telHref({ phone: null })).toBeNull()
    expect(read('SaleCtas.tsx')).toMatch(/href=\{tel\}/)
    expect(read('SaleLocationBar.tsx')).toMatch(/href=\{store\.directions\.href\}/)
    expect(read('SaleClose.tsx')).toMatch(/href=\{store\.schedule\.href\}/)
  })

  it('opens the shared lead dialog — the template posts nothing itself', () => {
    const code = readdirSync(templateDir)
      .filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'))
      .map(read)
      .join('\n')
    expect(read('SaleCtas.tsx')).toMatch(/useLeadCampaign\(\)/)
    for (const banned of ['fetch(', 'portalId', 'formGuid', 'hubspot', 'resend']) {
      expect(code.toLowerCase()).not.toContain(banned.toLowerCase())
    }
  })

  it('wraps the page in the store lead provider', () => {
    const page = readFileSync(new URL('./page.tsx', import.meta.url), 'utf8')
    expect(page).toMatch(/<StoreLeadProvider storeSlug=\{storeslug\}/)
  })
})

describe('store holiday-sale-event v2: the lead form is the national enquiry, reused', () => {
  const dallas = storeLeadCampaign('dallas')
  const stl = storeLeadCampaign('st-louis')

  it('posts to the same HubSpot form, unchanged', () => {
    expect(dallas.hubspotForm).toEqual(leadCampaign.hubspotForm)
    expect(dallas.hubspotForm).toEqual({ portalId: '21987263', formGuid: '6a40df6b-d339-413c-8f62-d6e8324f3959' })
  })

  it('keeps the routing source, tags, fields and consent', () => {
    expect(dallas.source).toBe(leadCampaign.source)
    // Nov 19, 2026: the national tags plus holiday-2026-lead (see lead-parity / store-lead tests).
    expect(dallas.shopifyTags).toEqual([...leadCampaign.shopifyTags, 'holiday-2026-lead'])
    expect(dallas.fields).toBe(leadCampaign.fields)
    expect(dallas.copy.consent).toBe(leadCampaign.copy.consent)
  })

  it('asks for a visit, not pricing and inventory (kawai-holiday-sale-visit-modal v2, Dec 9, 2026)', () => {
    expect(dallas.copy.headline).toBe('Schedule a visit')
    expect(dallas.copy.submitLabel).toBe('Request a Visit')
    expect(dallas.copy.successTitle).toBe('Visit request received.')
    for (const words of [dallas.copy.headline, dallas.copy.body, dallas.copy.submitLabel, dallas.copy.successTitle, dallas.copy.successBody]) {
      expect(words).toMatch(/visit/i)
      expect(words).not.toMatch(/pricing|inventory|\d+(\.\d+)?%/i)
    }
    // Same words on every store page, and the national dialog is untouched.
    expect(stl.copy).toEqual(dallas.copy)
    expect(leadCampaign.copy.headline).toBe('Contact a dealer near you')
    expect(leadCampaign.copy.submitLabel).toBe('Submit')
  })

  it('scopes only the analytics label to the store, keeping the national prefix', () => {
    expect(dallas.formName).toBe('fall_financing_enquiry_store_dallas')
    expect(stl.formName).toBe('fall_financing_enquiry_store_st_louis')
    expect(stl.formName.startsWith(leadCampaign.formName)).toBe(true)
  })

  it('labels the opener Schedule a Visit (was Request Inventory) and leaves the national config alone', () => {
    expect(dallas.copy.openLabel).toBe('Schedule a Visit')
    expect(dallas.copy.openLabel).toBe(VISIT_LABEL)
    expect(leadCampaign.copy.openLabel).toBe(CTA_LABEL)
    expect(leadCampaign.formName).toBe('fall_financing_enquiry')
  })
})

describe('store holiday-sale-event v5: the sale event ends December 31, 2026, with every offer', () => {
  // v3 added the sale event (Chance, #qa / card thread 1572326447140438136,
  // 9:35 AM PT Nov 19, 2026). v5, same thread, 12:19 PM PT Nov 19, 2026: "the
  // dates should be to the 31st of december across site, creatives, and meta
  // copy sheet."
  const fin = sale.promos.find((p) => p.id === 'financing')
  // Every way the retired end date could be written.
  const OLD_DATE = /Dec(ember)?\.?\s*5(th)?\b|\b5th\b|2026-12-05/i

  it('the hero and the close carry the sale event, ending on PROGRAM_END', () => {
    expect(SALE_EVENT).toEqual({
      label: 'Sale Event',
      offers: 'Exclusive offers until December 31, 2026',
      ends: 'Sale event ends December 31, 2026.',
    })
    expect(sale.hero.support).toBe(`Exclusive offers until ${PROGRAM_END}`)
    // kawai-store-clearance-banner fix 2: no "Limited Time Offer" eyebrow.
    expect(sale.close.eyebrow).toBeUndefined()
    expect(sale.close.heading).toBe(`Sale event ends ${PROGRAM_END}.`)
  })

  it('has no retired sale-event date left anywhere on the page', () => {
    expect(JSON.stringify(sale)).not.toMatch(OLD_DATE)
  })

  it('shows one end date: every dated line on the page is December 31, 2026', () => {
    const all = JSON.stringify(sale)
    const dates = all.match(/(January|February|March|April|May|June|July|August|September|October|November|December) \d{1,2}(st|nd|rd|th)?,? \d{4}/g) ?? []
    expect(dates.length).toBeGreaterThan(0)
    for (const d of dates) expect(d).toBe('December 31, 2026')
    // The hero and the close agree with each other and with the offers' terms.
    expect(sale.hero.support).toContain(PROGRAM_END)
    expect(sale.close.heading).toContain(PROGRAM_END)
    expect(sale.close.heading).not.toBe(coda.heading)
  })

  it('keeps the financing legal and the other offer dates verbatim (December 31, 2026)', () => {
    expect(PROGRAM_END).toBe('December 31, 2026')
    expect(FINANCING_RANGE).toBe('October 1 – December 31, 2026')
    expect(coda.heading).toBe('Offers end December 31, 2026')
    expect(financing.subhead.startsWith(TERMS_SENTENCE)).toBe(true)
    expect(TERMS_SENTENCE).toContain(FINANCING_RANGE)
    // The credit advertisement carries no marketing line: no sale-event copy in it.
    expect(JSON.stringify(fin)).not.toContain(SALE_EVENT.offers)
    expect(JSON.stringify(fin)).not.toContain(SALE_EVENT.ends)
  })
})

describe('store holiday-sale-event v4: fewer words, color division, Instrumental to the Holidays', () => {
  // Chance, #qa / card thread 1572326447140438136, 10:28 AM PT Nov 19, 2026:
  // "Can we redo the hero, too many words. Also I don't like instrumental to
  // holiday do instrumental to the holidays. I want a little bit more color
  // division. This of something cleaner for the graphics like Limited Time
  // “offer”".
  const templateDir = new URL('../../../../../components/sale-template/', import.meta.url)
  const read = (f: string) => readFileSync(new URL(f, templateDir), 'utf8')
  const code = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '')

  it('the hero is headline, one support line and the CTA pair, nothing else', () => {
    // kawai-store-clearance-banner (Dec 2, 2026) adds the client's announcement
    // band; it is outside the v4 word count below. Same task: the "Limited
    // Time Offer" badge is removed from the hero ("can we remove the limited
    // time offer"); fix 2 drops it from the close as well.
    expect(Object.keys(sale.hero).sort()).toEqual(['announcement', 'image', 'inset', 'lockup', 'support'])
    expect(sale.hero.badge).toBeUndefined()
    expect(`${HERO_BADGE.lead} ${HERO_BADGE.script}`).toBe('Limited Time Offer')
    const words = [lockupText(sale.hero.lockup), sale.hero.support]
      .join(' ')
      .split(/\s+/).length
    // v3's stack was 29 words before the buttons (pill, event line, lockup,
    // two-line sub-line, end line); v4 keeps it under 20.
    expect(words).toBeLessThan(20)
  })

  it('renders badge above the headline, then the support line, then the actions', () => {
    const hero = code('SaleHero.tsx')
    const badge = hero.indexOf('hero.badge.lead')
    const h1 = hero.indexOf('<Lockup lockup={hero.lockup}')
    const support = hero.indexOf('{hero.support}')
    const pair = hero.search(/<SaleCtaPair[^>]*placement="hero"/)
    expect(badge).toBeGreaterThan(0)
    expect(badge).toBeLessThan(h1)
    expect(h1).toBeLessThan(support)
    expect(support).toBeLessThan(pair)
    // No second paragraph, no second date line, no wordmark in the hero.
    expect(hero).not.toContain('subline')
    expect(hero).not.toContain('ending')
    expect(hero).not.toContain('<Wordmark')
  })

  it('keeps the sale-event date in the hero (v5: December 31, 2026)', () => {
    expect(sale.hero.support).toContain('December 31, 2026')
  })

  it('blocks the page in the existing Kawai palette only', () => {
    expect(code('SaleHero.tsx')).toContain('bg-kawai-red')
    expect(code('SaleClose.tsx')).toContain('bg-kawai-red')
    expect(code('SaleLocationBar.tsx')).toContain('bg-kawai-pearl')
    expect(code('SalePromos.tsx')).toContain('bg-kawai-pearl')
    // v5 polish: the pearl bands get neutral hairline edges, so they read as
    // blocks against the white field without darkening the pearl (a darker
    // tint drops the red eyebrows under AA 4.5:1).
    expect(code('SaleLocationBar.tsx')).toContain('border-y border-kawai-neutral')
    expect(code('SalePromos.tsx')).toContain('border-y border-kawai-neutral')
    const all = readdirSync(templateDir)
      .filter((f) => f.endsWith('.tsx'))
      .map(code)
      .join('\n')
    // No hand-typed colors: every band is a palette token.
    expect(all).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
    expect(all).not.toMatch(/rgb\(/)
  })

  it('says "Instrumental to the Holidays" and never "Instrumental to Holiday"', () => {
    const all = JSON.stringify(sale)
    expect(lockupText(sale.close.lockup)).toBe('Instrumental to the Holidays')
    expect(all.replace(/Instrumental to the Holidays/g, '')).not.toMatch(/Instrumental to (the )?Holiday/i)
    expect(sale.tagline).toBe('Instrumental to Life')
  })
})

describe('store holiday-sale-event v6: the page moved from /fall-financing', () => {
  // Chance, #qa / card thread 1572326447140438136, 1:05 PM PT Nov 19, 2026:
  // "make sure this page's endpoint is at store/[slug]/holdiay-sale-event"
  // (read as holiday-sale-event).
  const root = new URL('../../../../../../', import.meta.url)
  const page = readFileSync(new URL('./page.tsx', import.meta.url), 'utf8')
  const config = readFileSync(new URL('next.config.ts', root), 'utf8')
  const sitemap = readFileSync(new URL('src/app/sitemap.ts', root), 'utf8')

  it('lives at store/[storeslug]/holiday-sale-event, and the old store folder is gone', () => {
    expect(STORE_SALE_PATH).toBe('holiday-sale-event')
    expect(decodeURIComponent(new URL('.', import.meta.url).pathname)).toMatch(/\/store\/\[storeslug\]\/holiday-sale-event\/$/)
    expect(readdirSync(new URL('..', import.meta.url))).not.toContain(RETIRED_STORE_SALE_PATH)
  })

  it('sets its canonical and og:url to the new path', () => {
    expect(page).toMatch(/const url = `\$\{getSiteUrl\(site\)\}\/store\/\$\{storeslug\}\/\$\{STORE_SALE_PATH\}`/)
    expect(page).toMatch(/alternates: \{ canonical: url \}/)
    expect(page).not.toMatch(/\/fall-financing`/)
  })

  it('permanently redirects every store slug from the old path (national /fall-financing untouched)', () => {
    const block = config.match(/\{\s*source: '\/store\/:storeslug\/fall-financing',[\s\S]*?\}/)?.[0] ?? ''
    expect(block).toContain(`destination: '/store/:storeslug/${STORE_SALE_PATH}'`)
    expect(block).toMatch(/permanent: true/)
    expect(config).not.toMatch(/source: '\/fall-financing'/)
  })

  it('is listed in the sitemap for every active storefront', () => {
    expect(sitemap).toMatch(/add\(`\/store\/\$\{s\.slug\}\/\$\{STORE_SALE_PATH\}`/)
    expect(sitemap).not.toMatch(/\/store\/\$\{s\.slug\}\/fall-financing/)
  })
})

describe('store holiday-sale-event: factory direct (Chance, Nov 19, 2026)', () => {
  // "update the landing page to say factory direct somewhere for pianos (just subtle)"
  const bar = readFileSync(new URL('../../../../../components/sale-template/SaleLocationBar.tsx', import.meta.url), 'utf8')

  it('labels the location band, small caps, not a headline', () => {
    expect(FACTORY_DIRECT).toBe('Factory-direct Kawai Pianos')
    expect(sale.locationEyebrow).toBe(FACTORY_DIRECT)
    expect(bar).toMatch(/<p[\s\S]*?uppercase tracking-\[0\.32em\][\s\S]*?\{eyebrow\}\s*<\/p>/)
  })

  it('keeps the band label once, and out of the credit advertisement', () => {
    expect(JSON.stringify(sale).match(/factory-direct/gi)).toHaveLength(1)
    expect(JSON.stringify(sale.promos)).not.toMatch(/factory/i)
  })

  it('the v2 hero also says factory direct (band left in place pending Chance; flagged in result.md)', () => {
    expect(JSON.stringify(sale.hero)).toMatch(/Factory direct,/)
  })
})

describe('store holiday-sale-event v2 edits: the close names the store\'s showroom', () => {
  // Chance, voice 4:44–4:46 PM PT Nov 20, 2026: "Contact our showroom at
  // <Location> for pricing and inventory…", e.g. "Contact our showroom at St. Louis…".
  const storeFor = (slug: string, locationName = 'CMS Name') =>
    saleStoreFor(toSaleStore({ locationName, showroomInfo: { name: `Kawai ${locationName}` } }, slug))

  it('swaps the dealer lead-in for the showroom line, keeping the rest of the national coda', () => {
    expect(CLOSE_BODY).toBe(
      `Contact our showroom at ${LOCATION_TOKEN} for pricing and inventory. They will confirm which offers apply to the piano you want.`,
    )
    expect(sale.close.body).toBe(CLOSE_BODY)
    expect(coda.body).toBe(`${CTA_LEAD_IN} They will confirm which offers apply to the piano you want.`)
    expect(sale.close.body).not.toContain('Contact a dealer near you')
  })

  // kawai-store-contact-banner v1 (Nov 24, 2026): the place name comes from
  // the storefront record, not the store-inbox map.
  it('fills each of the four stores with its own place name from the storefront record', () => {
    expect(Object.keys(HOLIDAY_STORES).sort()).toEqual(Object.keys(HOLIDAY_STOREFRONT_FIXTURES).sort())
    for (const [slug, record] of Object.entries(HOLIDAY_STOREFRONT_FIXTURES)) {
      const name = (record as { locationName: string }).locationName
      const line = fillLocation(sale.close.body, saleStoreFor(toSaleStore(record as never, slug)))
      expect(line.startsWith(`Contact our showroom at ${name} for pricing and inventory.`)).toBe(true)
      expect(line).not.toContain(LOCATION_TOKEN)
    }
  })

  it('no longer pins the place name from the store-inbox map', () => {
    // A record that names itself differently keeps its own name.
    expect(fillLocation(sale.close.body, storeFor('st-louis', 'Chesterfield'))).toContain('showroom at Chesterfield for')
    expect(fillLocation(sale.close.body, storeFor('dallas', 'Plano'))).toContain('showroom at Plano for')
    const content = readFileSync(new URL('./_content.ts', import.meta.url), 'utf8')
    expect(content).not.toContain('holidayStoreFor')
    expect(content).not.toContain('St. Louis')
  })

  it('falls back to the storefront location name for any other slug', () => {
    expect(fillLocation(sale.close.body, storeFor('austin', 'Austin'))).toContain('showroom at Austin for')
    expect(toSaleStore({ showroomInfo: { name: 'Kawai X' } }, 'x').location).toBe('Kawai X')
  })

  it('leaves the national lead-in alone; the mid-page lead-in says "Contact the store" (v2)', () => {
    expect(CTA_LEAD_IN).toBe('Contact a dealer near you for pricing and inventory.')
    expect(sale.cta.leadIn).toBe('Contact the store for pricing and inventory.')
    expect(sale.cta.leadIn).not.toBe(CTA_LEAD_IN)
  })

  it('the template fills the placeholder in the close', () => {
    const close = readFileSync(new URL('../../../../../components/sale-template/SaleClose.tsx', import.meta.url), 'utf8')
    expect(close).toContain('{fillLocation(close.body, store)}')
  })
})

describe('store holiday-sale-event v2 edits: the exclusive-offers line is unchanged', () => {
  // The email's "Then the exclusive offer until…" was cut off; the line stays
  // as it is until Chance gives the wording.
  it('keeps "Exclusive offers until December 31, 2026" as the hero support line', () => {
    expect(sale.hero.support).toBe('Exclusive offers until December 31, 2026')
  })
})

describe('kawai-store-contact-banner v1: "Contact the store" with each store\'s own address and phone', () => {
  const fin = sale.promos.find((p) => p.id === 'financing')
  // Live showroomInfo, https://kawaius.com/api/storefronts/by-slug/<slug> (Nov 24, 2026),
  // matching the fixtures copied from Payload Nov 23.
  const want = {
    dallas: { name: 'Dallas', address: '601 W Plano Pkwy, Ste 153, Plano, TX 75075', phone: '(972) 379-2200', tel: 'tel:9723792200' },
    houston: { name: 'Houston', address: '5800 Richmond Ave, Houston, TX 77057, USA', phone: '(713) 904-0001', tel: 'tel:7139040001' },
    denver: { name: 'Denver', address: '3191 South Broadway, Englewood, CO 80113', phone: '(720) 762-4938', tel: 'tel:7207624938' },
    'st-louis': {
      name: 'St. Louis',
      address: '18521 Outlet Boulevard, Suite 527, Chesterfield, Missouri 63005',
      phone: '(636) 778-0477',
      tel: 'tel:6367780477',
    },
  } as const

  for (const [slug, w] of Object.entries(want)) {
    it(`${slug}: renders "Contact the store", then ${w.name}, its address and its phone`, () => {
      const record = HOLIDAY_STOREFRONT_FIXTURES[slug as keyof typeof want]
      const store = saleStoreFor(toSaleStore(record as never, slug))
      expect(storeContactLines(store)).toEqual(w)
      const html = renderToStaticMarkup(<StoreContact lead={fin!.storeContact!.lead} store={store} />)
      const text = html.replace(/<[^>]+>/g, '|')
      expect(text).toContain('|Contact the store|')
      expect(text).toContain(`|${w.name}|`)
      expect(text).toContain(`|${w.address}|`)
      expect(html).toContain(`href="${w.tel}"`)
      expect(text).toContain(`|${w.phone}|`)
      if (slug !== 'st-louis') expect(html).not.toContain('St. Louis')
      expect(html).not.toContain('Meadows Circle')
      expect(html).not.toContain('265-2866')
    })
  }

  it('leaves out a missing address or phone rather than inventing one', () => {
    const store = toSaleStore({ showroomInfo: { name: 'Denver' } }, 'denver')
    const html = renderToStaticMarkup(<StoreContact lead="Contact the store" store={store} />)
    expect(html).toContain('Denver')
    expect(html).not.toContain('tel:')
    expect(html.match(/<p/g)?.length).toBe(2)
  })

  it('the financing spread renders the block from the page store', () => {
    const promos = readFileSync(new URL('../../../../../components/sale-template/SalePromos.tsx', import.meta.url), 'utf8')
    expect(promos).toContain('<StoreContact lead={promo.storeContact.lead} store={actions.store} />')
  })
})

describe('store holiday-sale-event: the clearance announcement band (kawai-store-clearance-banner, Dec 2, 2026)', () => {
  const renderHero = (hero: typeof sale.hero) =>
    renderToStaticMarkup(
      <LeadCampaignProvider config={storeLeadCampaign('dallas')}>
        <SaleHero hero={hero} cta={sale.cta} callLabel={sale.callLabel} ctaId="t" />
      </LeadCampaignProvider>,
    )

  it('carries the client\'s clearance line verbatim and the financing line as "every product" (user, Dec 2, 2026)', () => {
    expect(CLEARANCE_LINE).toBe('Factory demand immediate clearance')
    expect(FINANCING_LINE).toBe('0% financing on every product')
    expect(STORE_ANNOUNCEMENT).toEqual(['Factory demand immediate clearance', '0% financing on every product'])
    expect(sale.hero.announcement).toEqual(STORE_ANNOUNCEMENT)
  })

  it('matches the financing spread heading word for word', () => {
    const fin = sale.promos.find((p) => p.id === 'financing')
    expect(fin?.heading).toEqual({ kind: 'text', text: FINANCING_LINE })
  })

  it('renders at the top of the hero as plain text, with no Limited Time Offer badge and the lockup the only h1', () => {
    const html = renderHero(sale.hero)
    const band = html.indexOf('data-hero-announcement')
    expect(band).toBeGreaterThan(-1)
    expect(band).toBeLessThan(html.search(/<h1[\s>]/))
    expect(html).not.toContain(HERO_BADGE.lead)
    expect(html).toContain('>Factory demand immediate clearance<')
    expect(html).toContain('>0% financing on every product<')
    expect(html.match(/<h1[\s>]/g)?.length).toBe(1)
    expect(html.match(/<h2[\s>]/g)).toBeNull()
  })

  it('renders no band when a hero has no announcement (other sale pages)', () => {
    const { announcement: _a, ...rest } = sale.hero
    const html = renderHero(rest)
    expect(html).not.toContain('data-hero-announcement')
  })

  it('keeps the announcement out of the title and meta description', () => {
    expect(META_DESCRIPTION).not.toContain('%')
    expect(lockupText(sale.hero.lockup)).not.toContain('%')
  })
})

describe('kawai-store-clearance-banner fix 2 (Chance, Dec 2, 2026)', () => {
  const store = toSaleStore({ showroomInfo: { name: 'Kawai Dallas', phone: '(972) 379-2200' } }, 'dallas')
  const page = renderToStaticMarkup(
    <LeadCampaignProvider config={storeLeadCampaign('dallas')}>
      <SaleTemplate content={sale} store={store} />
    </LeadCampaignProvider>,
  )

  it('has no "Limited Time Offer" anywhere on the store holiday page', () => {
    expect(JSON.stringify(sale)).not.toMatch(/Limited Time/i)
    expect(page).not.toMatch(/Limited Time/i)
    expect(page).toContain(`Sale event ends ${PROGRAM_END}.`)
  })

  it('works the clearance line into the body, over the factory-boxed checklist, as a plain line', () => {
    expect(FACTORY_BOXED.eyebrow).toBe('Factory demand immediate clearance')
    const section = page.slice(page.indexOf('id="factory-boxed"'))
    expect(section.indexOf('Factory demand immediate clearance')).toBeLessThan(section.search(/<h2[\s>]/))
    expect(section).toMatch(/<p[^>]*>Factory demand immediate clearance<\/p>/)
  })

  it('keeps one h1 on the page', () => {
    expect(page.match(/<h1[\s>]/g)?.length).toBe(1)
  })

  it('the shared strip is slim: small semibold type, no forced uppercase, a dot separator', () => {
    const html = renderToStaticMarkup(<SaleAnnouncement lines={STORE_ANNOUNCEMENT} />)
    expect(html).toContain('data-hero-announcement')
    expect(html).toContain('font-semibold')
    expect(html).not.toMatch(/font-black|uppercase/)
    expect(html).toContain('rounded-full')
    expect(renderToStaticMarkup(<SaleAnnouncement lines={[]} />)).toBe('')
  })

  it('kawai-store-factory-fresh fix 1: the strip is NOT on the storefront home page (holiday pages only)', () => {
    const src = readFileSync(new URL('../page.tsx', import.meta.url), 'utf8')
    expect(src).not.toMatch(/<SaleAnnouncement|STORE_ANNOUNCEMENT/)
    expect(src).not.toMatch(/\b(headers|cookies)\(\)/)
  })
})

describe('kawai-store-clearance-banner fix 4: no Request Inventory on the store holiday page (Mori, Kawai, via Chance, Dec 2, 2026)', () => {
  const withPhone = toSaleStore({ showroomInfo: { name: 'Kawai Dallas', phone: '(972) 379-2200' } }, 'dallas')
  const noPhone = toSaleStore({ showroomInfo: { name: 'Kawai Denver' } }, 'denver')
  const renderPage = (store: ReturnType<typeof toSaleStore>) =>
    renderToStaticMarkup(
      <LeadCampaignProvider config={storeLeadCampaign(store.slug)}>
        <SaleTemplate content={sale} store={store} />
      </LeadCampaignProvider>,
    )

  it('renders no Request Inventory anywhere; Call Now is the solid primary in every placement', () => {
    const html = renderPage(withPhone)
    expect(html).not.toMatch(/Request Inventory/i)
    expect(html).not.toContain('data-cta="request-inventory"')
    for (const placement of ['hero', 'offers', 'financing', 'close', 'sticky']) {
      expect(html).toMatch(new RegExp(`data-cta="call-now" data-cta-placement="${placement}"`))
    }
    const call = html.slice(html.indexOf('data-cta="call-now"'), html.indexOf('</a>', html.indexOf('data-cta="call-now"')))
    expect(call).toContain('bg-kawai-red')
    expect(call).toContain('Call Now')
  })

  it('leaves no empty action band when the store has no phone', () => {
    const html = renderPage(noPhone)
    expect(html).not.toMatch(/Request Inventory|data-cta="call-now"|data-sale-sticky/)
    expect(html).not.toContain('data-sale-cta="offers"')
    expect(html).not.toContain(STORE_CTA_LEAD_IN)
    expect(html).not.toMatch(/data-sale-cta="hero"|data-sale-cta="close"|data-sale-cta="financing"/)
    // The store contact block still names the store.
    expect(html).toContain('Contact the store')
  })

  it('the national content keeps Request Inventory', async () => {
    const national = await import('@/app/(frontend)/holiday-sale-event/_content')
    const v1 = await import('@/app/(frontend)/store/[storeslug]/holiday-sale-eventv1/_content')
    expect(JSON.stringify(national)).toContain('Request Inventory')
    expect(v1.fallFinancingSale.cta.requestLabel).toBe('Request Inventory')
  })
})

describe('kawai-holiday-sale-visit-modal v2: Schedule a Visit opens the lead form in the close (Chance, Dec 9, 2026)', () => {
  // Every store record carries a Calendly URL, which used to render as the
  // close's Schedule Visit link.
  const CALENDLY = 'https://calendly.com/kawai-store/visit'
  const storeFor = (slug: keyof typeof HOLIDAY_STOREFRONT_FIXTURES) =>
    saleStoreFor(toSaleStore({ ...(HOLIDAY_STOREFRONT_FIXTURES[slug] as object), calendlyUrl: CALENDLY }, slug))
  const renderPage = (store: ReturnType<typeof toSaleStore>, content = sale) =>
    renderToStaticMarkup(
      <LeadCampaignProvider config={storeLeadCampaign(store.slug)}>
        <SaleTemplate content={content} store={store} />
      </LeadCampaignProvider>,
    )
  const closeOf = (html: string) => html.slice(html.indexOf('aria-labelledby="sale-close"'))

  for (const slug of ['denver', 'houston', 'dallas', 'st-louis'] as const) {
    it(`${slug}: no Schedule Visit link and no calendly.com link; one Schedule a Visit button in the close`, () => {
      const store = storeFor(slug)
      expect(store.schedule?.href).toBe(CALENDLY)
      const html = renderPage(store)
      expect(html).not.toContain('calendly.com')
      expect(html).not.toContain('data-cta="schedule-visit"')
      expect(html).not.toMatch(/>Schedule Visit</)
      // One button, in the close only (not the hero, location band, offers or phone bar).
      expect(html.match(/data-cta="schedule-a-visit"/g)).toHaveLength(1)
      expect(closeOf(html)).toMatch(/<button type="button" aria-haspopup="dialog" data-cta="schedule-a-visit" data-cta-placement="close"/)
      expect(closeOf(html)).toContain('Schedule a Visit')
      // Call Now stays; Request Inventory stays off.
      expect(closeOf(html)).toContain('data-cta="call-now" data-cta-placement="close"')
      expect(html).not.toContain('data-cta="request-inventory"')
      expect(html).not.toMatch(/Request Inventory/i)
    })
  }

  it('the button opens the page lead dialog (useLeadCampaign), no second form or provider', () => {
    const templateDir = new URL('../../../../../components/sale-template/', import.meta.url)
    const ctas = readFileSync(new URL('SaleCtas.tsx', templateDir), 'utf8')
    const button = ctas.slice(ctas.indexOf('export function SaleVisitButton'), ctas.indexOf('export function SaleLinkButton'))
    expect(button).toMatch(/const \{ open \} = useLeadCampaign\(\)/)
    expect(button).toMatch(/onClick=\{open\}/)
    for (const f of ['SaleClose.tsx', 'SaleCloseCinematic.tsx']) {
      const src = readFileSync(new URL(f, templateDir), 'utf8')
      expect(src).toMatch(/cta\.visitLabel \?[\s\S]*<SaleVisitButton/)
      expect(src).not.toMatch(/LeadCampaignProvider|StoreLeadProvider/)
    }
    expect(sale.cta.visitLabel).toBe(VISIT_LABEL)
    expect(VISIT_LABEL).toBe('Schedule a Visit')
  })

  it('the national page and the frozen v1 backup do not set it: their close is unchanged', async () => {
    const national = await import('@/app/(frontend)/holiday-sale-event/_content')
    const v1 = await import('@/app/(frontend)/store/[storeslug]/holiday-sale-eventv1/_content')
    expect(JSON.stringify(national)).not.toContain('visitLabel')
    expect(v1.fallFinancingSale.cta.visitLabel).toBeUndefined()
    // The v1 backup still renders the store's own Schedule Visit link.
    const html = renderPage(storeFor('dallas'), v1.fallFinancingSale)
    expect(html).toContain('data-cta="schedule-visit"')
    expect(html).toContain(CALENDLY)
    expect(html).not.toContain('data-cta="schedule-a-visit"')
  })
})
