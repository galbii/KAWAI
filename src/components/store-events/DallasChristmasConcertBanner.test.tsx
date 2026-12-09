import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  CONCERT_BANNER_END,
  CONCERT_FLYER,
  CONCERT_TICKETS_URL,
  DallasChristmasConcertBanner,
  showsChristmasConcert,
} from './DallasChristmasConcertBanner'

const before = new Date('2026-12-09T12:00:00-06:00')
const render = (storeslug: string, now: Date) =>
  renderToStaticMarkup(<DallasChristmasConcertBanner storeslug={storeslug} now={now} />)

describe('Dallas Christmas concert banner: where', () => {
  it('shows on dallas only', () => {
    expect(render('dallas', before)).toContain('data-banner="dallas-christmas-concert"')
    for (const slug of ['houston', 'denver', 'st-louis', 'buena-park', '', 'dallas-2']) {
      expect(render(slug, before)).toBe('')
    }
  })

  it('is mounted directly below the NewsCarousel hero, not above it', () => {
    const page = readFileSync('src/app/(frontend)/store/[storeslug]/page.tsx', 'utf8')
    const bannerTag = '<DallasChristmasConcertBanner storeslug={storeslug} />'
    const bandTag = '<FactoryFreshBand storeslug={storeslug} />'
    const banner = page.indexOf(bannerTag)
    const band = page.indexOf(bandTag)
    const carousel = page.indexOf('<NewsCarousel')
    const carouselEnd = page.indexOf('/>', carousel) + '/>'.length
    const backToSchool = page.indexOf('<BackToSchoolPromo')
    const holiday = page.indexOf('<HolidaySaleBanner')
    expect(band).toBeGreaterThan(-1)
    expect(carousel).toBeGreaterThan(band)
    // Mounted once, after the hero and before the other under-hero promos.
    expect(page.indexOf(bannerTag, banner + 1)).toBe(-1)
    expect(banner).toBeGreaterThan(carousel)
    expect(banner).toBeLessThan(backToSchool)
    expect(banner).toBeLessThan(holiday)
    // Nothing renders between the hero and the banner, and the Factory Fresh
    // band still sits directly above the hero.
    const strip = (s: string) => s.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').trim()
    expect(strip(page.slice(carouselEnd, banner))).toBe('')
    expect(strip(page.slice(band + bandTag.length, carousel))).toBe('')
  })
})

describe('Dallas Christmas concert banner: when', () => {
  it('ends when the event ends: December 22, 2026, 8:00 PM Central', () => {
    expect(CONCERT_BANNER_END).toBe('2026-12-22T20:00:00-06:00')
    expect(new Date(CONCERT_BANNER_END).toISOString()).toBe('2026-12-23T02:00:00.000Z')
    expect(showsChristmasConcert('dallas', new Date('2026-12-22T18:00:00-06:00'))).toBe(true)
    expect(showsChristmasConcert('dallas', new Date('2026-12-22T19:59:59-06:00'))).toBe(true)
    expect(showsChristmasConcert('dallas', new Date('2026-12-23T02:00:00Z'))).toBe(false)
    expect(showsChristmasConcert('dallas', new Date('2026-12-22T23:59:59-06:00'))).toBe(false)
    expect(showsChristmasConcert('dallas', new Date('2027-01-01T00:00:00-06:00'))).toBe(false)
  })

  it('renders nothing after the event', () => {
    expect(render('dallas', new Date('2026-12-22T20:00:01-06:00'))).toBe('')
  })
})

describe('Dallas Christmas concert banner: content', () => {
  const html = render('dallas', before)

  it('shows the whole flyer with the event name and date in its alt text', () => {
    expect(existsSync(`public${CONCERT_FLYER.src}`)).toBe(true)
    expect(CONCERT_FLYER.alt).toContain('A Very Kawai Christmas')
    expect(CONCERT_FLYER.alt).toContain('December 22, 2026')
    expect(html).toContain('alt="&quot;A Very Kawai Christmas&quot;: Holiday Classics by Candlelight, December 22, 2026')
    // Width-driven at its own ratio: never object-cover cropped.
    expect(html).toContain('h-auto w-full')
    expect(html).not.toContain('object-cover')
  })

  it('has a Get Tickets button to Eventbrite in a new tab', () => {
    expect(CONCERT_TICKETS_URL).toBe(
      'https://www.eventbrite.com/e/a-very-kawai-christmas-holiday-classics-by-candlelight-tickets-2005983791520',
    )
    expect(html).toContain(`href="${CONCERT_TICKETS_URL}"`)
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).toContain('Get Tickets')
  })

  it('adds no heading (the page keeps its one h1)', () => {
    expect(html).not.toMatch(/<h[1-6]/)
  })
})
