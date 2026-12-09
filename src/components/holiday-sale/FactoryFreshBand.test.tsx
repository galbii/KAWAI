import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import { FactoryFreshBand, FACTORY_FRESH_STORES, FACTORY_FRESH_COPY, showsFactoryFresh } from './FactoryFreshBand'

const render = (storeslug: string) => renderToStaticMarkup(<FactoryFreshBand storeslug={storeslug} />)
const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

describe('Factory Direct, Factory Fresh band (kawai-store-factory-fresh)', () => {
  it('covers exactly the four KPG stores', () => {
    expect([...FACTORY_FRESH_STORES].sort()).toEqual(['dallas', 'denver', 'houston', 'st-louis'])
    expect(FACTORY_FRESH_COPY).toBe('Factory Direct, Factory Fresh')
  })

  for (const slug of FACTORY_FRESH_STORES) {
    it(`${slug}: renders the client's copy in the display serif, as a <p>, not a heading`, () => {
      const html = render(slug)
      expect(html).toContain('data-band="factory-fresh"')
      expect(text(html)).toBe('Factory Direct, Factory Fresh')
      expect(html).toMatch(/<p[^>]*>/)
      expect(html).not.toMatch(/<h[1-6]/)
      expect(html).toContain('--font-holiday-display')
      expect(html).toContain('font-weight:900')
      expect(html).toContain('clamp(2rem, 7vw, 4rem)')
    })
  }

  it('renders nothing for any other storefront', () => {
    for (const slug of ['buena-park', 'kansas-city', 'chicago', '', 'dallas-2', 'holiday-sale-event']) {
      expect(render(slug)).toBe('')
      expect(showsFactoryFresh(slug)).toBe(false)
    }
  })

  it('is server-safe and not holiday-gated', () => {
    const src = readFileSync('src/components/holiday-sale/FactoryFreshBand.tsx', 'utf8')
    expect(src).not.toMatch(/^\s*['"]use client['"]/m)
    expect(src).not.toMatch(/holidayDaysUntilDeadline|HOLIDAY_BANNER_END/)
  })

  it('is the first thing under the header on the store homepage: above the news carousel, no clearance strip, outside the holiday gate', () => {
    const home = readFileSync(join('src/app/(frontend)/store/[storeslug]', 'page.tsx'), 'utf8')
    const h1 = home.indexOf('<h1 className="sr-only">')
    const band = home.indexOf('<FactoryFreshBand storeslug={storeslug} />')
    const carousel = home.indexOf('<NewsCarousel ')
    expect(home).not.toContain('<SaleAnnouncement')
    expect(band).toBeGreaterThan(h1)
    expect(carousel).toBeGreaterThan(band)
    // Nothing renders between the sr-only h1 and the band (comments only),
    // except the dated, Dallas-only "A Very Kawai Christmas" event banner
    // (kawai-dallas-xmas-concert-banner, Chance, Dec 9, 2026: "at the top"),
    // which renders nothing after Dec 22, 2026.
    const between = home.slice(home.indexOf('</h1>', h1) + 5, band).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim()
    expect(between).toBe('<DallasChristmasConcertBanner storeslug={storeslug} />')
    // Still exactly one h1 on the page (the sr-only showroom name).
    expect(home.match(/<h1[\s>]/g)?.length).toBe(1)
  })
})
