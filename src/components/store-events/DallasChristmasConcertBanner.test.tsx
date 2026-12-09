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

  it('is mounted at the top of the store page, above the Factory Fresh band', () => {
    const page = readFileSync('src/app/(frontend)/store/[storeslug]/page.tsx', 'utf8')
    const banner = page.indexOf('<DallasChristmasConcertBanner storeslug={storeslug} />')
    expect(banner).toBeGreaterThan(page.indexOf('<h1 className="sr-only">'))
    expect(banner).toBeLessThan(page.indexOf('<FactoryFreshBand'))
  })
})

describe('Dallas Christmas concert banner: when', () => {
  it('ends at the end of December 22, 2026, Central time', () => {
    expect(CONCERT_BANNER_END).toBe('2026-12-23T00:00:00-06:00')
    expect(showsChristmasConcert('dallas', new Date('2026-12-22T20:00:00-06:00'))).toBe(true)
    expect(showsChristmasConcert('dallas', new Date('2026-12-22T23:59:59-06:00'))).toBe(true)
    expect(showsChristmasConcert('dallas', new Date('2026-12-23T00:00:00-06:00'))).toBe(false)
    expect(showsChristmasConcert('dallas', new Date('2027-01-01T00:00:00-06:00'))).toBe(false)
  })

  it('renders nothing after the event', () => {
    expect(render('dallas', new Date('2026-12-23T00:00:01-06:00'))).toBe('')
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
