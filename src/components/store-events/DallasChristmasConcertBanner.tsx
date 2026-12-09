import Image from 'next/image'
import { TicketIcon } from '@heroicons/react/24/solid'
import { SANS } from '@/components/sale-template/tokens'

/**
 * "A Very Kawai Christmas" event banner (kawai-dallas-xmas-concert-banner,
 * board 6b19a53d, Chance, Dec 9, 2026): Kawai Dallas asked for the event and
 * its ticket link on the Dallas store homepage.
 *
 * Event facts, from the card and the client's flyer: Holiday Classics by
 * Candlelight, December 22, 2026, 6-8pm, presented by Mementos Music Group at
 * Kawai Piano Gallery Plano, with Aram Arakelyan on piano.
 */

/** The only storefront that shows it. */
export const CONCERT_STORE = 'dallas'

/** Tickets (Eventbrite), from the card. */
export const CONCERT_TICKETS_URL =
  'https://www.eventbrite.com/e/a-very-kawai-christmas-holiday-classics-by-candlelight-tickets-2005983791520'

/** The client's flyer, full 1800x1200 artwork as WebP; shown whole, never cropped. */
export const CONCERT_FLYER = {
  src: '/images/events/a-very-kawai-christmas-dallas-2026.webp',
  width: 1800,
  height: 1200,
  alt: '"A Very Kawai Christmas": Holiday Classics by Candlelight, December 22, 2026, 6 to 8pm, presented by Mementos Music Group at Kawai Piano Gallery Plano, with Aram Arakelyan on piano',
} as const

/**
 * Hidden once the event ends: December 22, 2026, 8:00 PM Central (Plano, TX;
 * UTC-6 in December) = 2026-12-23T02:00:00Z. The store page is ISR'd hourly,
 * so the banner can linger at most one stale window past this.
 */
export const CONCERT_BANNER_END = '2026-12-22T20:00:00-06:00'

export function showsChristmasConcert(storeslug: string, now: Date = new Date()): boolean {
  if (storeslug.trim().toLowerCase() !== CONCERT_STORE) return false
  return now.getTime() < new Date(CONCERT_BANNER_END).getTime()
}

/**
 * The banner at the top of /store/dallas: the flyer, then a solid Kawai red
 * "Get Tickets" button to Eventbrite in a new tab.
 *
 * The flyer carries the event's words, so the alt text repeats them in full.
 * No heading: the page keeps its single sr-only h1. Server-safe: no hooks, no
 * 'use client'. Renders nothing on other storefronts or after the event.
 */
export function DallasChristmasConcertBanner({ storeslug, now }: { storeslug: string; now?: Date }) {
  if (!showsChristmasConcert(storeslug, now)) return null

  return (
    <section
      aria-label="A Very Kawai Christmas: holiday concert, December 22, 2026"
      data-banner="dallas-christmas-concert"
      className="border-b border-kawai-black/10 bg-kawai-pearl px-4 py-6 sm:px-8 sm:py-10"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        {/* Whole flyer at its own 3:2 ratio: width-driven, height auto, so
            nothing is cropped on phones. Capped at max-w-3xl so Get Tickets
            stays on the first screen on desktop. */}
        <Image
          src={CONCERT_FLYER.src}
          width={CONCERT_FLYER.width}
          height={CONCERT_FLYER.height}
          alt={CONCERT_FLYER.alt}
          priority
          sizes="(max-width: 800px) 100vw, 768px"
          className="h-auto w-full rounded-lg shadow-[0_24px_48px_-28px_var(--color-kawai-black)] ring-1 ring-kawai-black/10"
        />

        {/* White on kawai-red ~5:1; min-h-12 keeps the tap target 48px. */}
        <a
          href={CONCERT_TICKETS_URL}
          target="_blank"
          rel="noopener noreferrer"
          data-cta="get-tickets"
          data-cta-placement="store-home-event-banner"
          className="group mt-6 inline-flex min-h-12 w-full max-w-sm items-center justify-center gap-2 whitespace-nowrap rounded-full bg-kawai-red px-8 py-3 text-base font-semibold text-white shadow-[0_14px_30px_-16px_var(--color-kawai-red)] transition duration-300 hover:-translate-y-0.5 hover:bg-kawai-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kawai-red sm:mt-8 sm:w-auto"
          style={{ fontFamily: SANS }}
        >
          <TicketIcon aria-hidden className="h-5 w-5 transition-transform group-hover:-rotate-12" />
          Get Tickets
          <span className="sr-only"> (opens Eventbrite in a new tab)</span>
        </a>
      </div>
    </section>
  )
}
