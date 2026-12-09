import { CalendarDaysIcon } from '@heroicons/react/24/solid'
import { PromoReveal } from '@/components/fall-promo'
import { Lockup } from './Lockup'
import { Wordmark } from './Wordmark'
import { SaleCloseCinematic } from './SaleCloseCinematic'
import { SaleCtaPair, SaleVisitButton } from './SaleCtas'
import { fillLocation } from './store'
import { DISPLAY, SANS } from './tokens'
import type { SaleCloseContent, SaleCta, SaleStore } from './types'

/**
 * The close, in two blocks (v4, Nov 19, 2026, "a little bit more color
 * division"):
 *
 * 1. A Kawai red band with the campaign's eyebrow and dated line in white
 *    (white on Kawai red: 4.8:1).
 * 2. The white field the page began on: the closing lockup ("Instrumental to
 *    the Holidays"), the campaign's one line, Request Inventory (solid Kawai
 *    red) and Call Now (black outline) as a pair, Schedule Visit as a quieter
 *    third under them (v2, Nov 19, 2026), then the wordmark over
 *    "Instrumental to Life".
 *
 * Schedule Visit appears only when the store has a real booking target
 * (`toSaleStore`); nothing is invented. When the content sets
 * `cta.visitLabel` (the store holiday pages since
 * kawai-holiday-sale-visit-modal v2, Dec 9, 2026), that spot is a button
 * opening the page's lead dialog instead, and the Calendly link never renders.
 *
 * With `close.image` set (the national page only), the close is the cinematic
 * full-bleed photo close instead (`SaleCloseCinematic`). Without it, the
 * output below is unchanged.
 */
export function SaleClose({
  close,
  store,
  cta,
  callLabel,
  tagline,
  ctaId,
}: {
  close: SaleCloseContent
  /** Optional: without a store there is no Schedule Visit and no store phone line. */
  store?: SaleStore | undefined
  cta: SaleCta
  callLabel: string
  tagline: string
  /** The pair's id: the phone bar hides once it is on screen. */
  ctaId: string
}) {
  if (close.image) {
    return (
      <SaleCloseCinematic
        close={close}
        image={close.image}
        store={store}
        cta={cta}
        callLabel={callLabel}
        tagline={tagline}
        ctaId={ctaId}
      />
    )
  }
  return (
    <section aria-labelledby="sale-close" style={{ fontFamily: SANS }}>
      <div className="bg-kawai-red px-5 py-12 text-center text-white sm:px-10 sm:py-16">
        <PromoReveal className="mx-auto max-w-3xl">
          {close.eyebrow && (
            <p data-reveal="rise" className="mb-4 text-xs font-semibold uppercase tracking-[0.3em] text-white">
              {close.eyebrow}
            </p>
          )}
          <p
            data-reveal="rise"
            className="mx-auto max-w-xl text-balance text-[clamp(1.6rem,3.4vw,2.4rem)] leading-tight text-white"
            style={{ fontFamily: DISPLAY, fontWeight: 900 }}
          >
            {close.heading}
          </p>
        </PromoReveal>
      </div>

      <PromoReveal className="mx-auto max-w-3xl bg-white px-5 pb-20 pt-16 text-center sm:px-10 sm:pb-28 sm:pt-20">
        <div data-reveal="rise">
          <Lockup lockup={close.lockup} id="sale-close" size="xl" />
        </div>
        <p data-reveal="rise" className="mx-auto mt-10 max-w-lg leading-relaxed text-kawai-black/75">
          {fillLocation(close.body, store)}
        </p>

        <div id={ctaId} data-reveal="pop" className="mt-10 flex flex-col items-center gap-5">
          <SaleCtaPair cta={cta} callLabel={callLabel} store={store} placement="close" size="lg" />
          {cta.visitLabel ? (
            <SaleVisitButton label={cta.visitLabel} placement="close" size="lg" className="w-full max-w-sm sm:w-auto" />
          ) : store?.schedule && (
            <a
              href={store.schedule.href}
              {...(store.schedule.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              data-cta="schedule-visit"
              data-cta-placement="close"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-kawai-black underline decoration-kawai-black/25 underline-offset-[6px] transition hover:text-kawai-red hover:decoration-kawai-red focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kawai-black"
            >
              <CalendarDaysIcon aria-hidden className="h-5 w-5" />
              {store.schedule.label}
            </a>
          )}
        </div>

        {store?.phone && (
          <p data-reveal="fade" className="mt-6 text-sm text-kawai-muted">
            {store.name} · {store.phone}
          </p>
        )}

        <div data-reveal="fade" className="mt-16 flex justify-center">
          <Wordmark tagline={tagline} />
        </div>
      </PromoReveal>
    </section>
  )
}
