import Link from 'next/link'
import { ArrowRightIcon } from '@heroicons/react/24/solid'
import { SaleCallButton } from '@/components/sale-template/SaleCtas'
import { telHref, toSaleStore, type StorefrontLike } from '@/components/sale-template/store'
import { DISPLAY, SANS } from '@/components/sale-template/tokens'
import { PROGRAM_END } from '@/app/(frontend)/fall-financing/_components/campaign'
import { holidayFinancing } from '@/app/(frontend)/store/[storeslug]/holiday-sale-event/financing'
import { CLEARANCE_LINE } from '@/app/(frontend)/store/[storeslug]/holiday-sale-event/_content'
import { STORE_SALE_PATH } from '@/app/(frontend)/store/[storeslug]/holiday-sale-event/sale-path'
import { StoreLeadProvider } from '@/app/(frontend)/store/[storeslug]/holiday-sale-event/StoreLeadProvider'
import { holidayDaysUntilDeadline } from './campaign'

interface HolidaySaleBannerProps {
  storeslug: string
  /** The storefront record: name and phone are read from it, never typed. */
  storefront?: StorefrontLike | null
  /** The holiday page's own dry-run switch (FALL_FINANCING_TEST_MODE), read on the server. */
  testMode?: boolean
  /** Test seam; the page never passes it. */
  now?: Date
}

/** This store's live holiday sale page. Never the /holiday-sale-eventv1 backup. */
export const holidaySaleHref = (storeslug: string) => `/store/${storeslug}/${STORE_SALE_PATH}`

/** The existing labels from the holiday page (its _content.ts), not new copy. */
const CALL_LABEL = 'Call Now'
const SEE_SALE_LABEL = 'See the Sale'

/**
 * The holiday sale banner on the storefront home page, directly under the news
 * carousel.
 *
 * kawai-store-contact-banner v1 (Chance, relayed by Marcy, 8:38 AM PT Nov 24,
 * 2026): restyled to match the /holiday-sale-event hero (SaleHero): a cream
 * field (Kawai pearl), the store name between red rules, the headline in the
 * holiday display serif (Fraunces 900, `--font-holiday-display`), and the
 * hero's own pair: solid Kawai red Request Inventory, which opens the holiday
 * page's existing lead form (StoreLeadProvider, no new form), and Call Now, a
 * tel: link to this store's own phone, left out when the record has none.
 * kawai-store-clearance-banner fix 4 (Dec 2, 2026): Request Inventory is
 * removed at the client's request; Call Now (solid red) is the one button,
 * and the button row is left out entirely when the store has no phone.
 * kawai-store-factory-fresh (Dec 2, 2026): See the Sale moves from a small text
 * link into the button row as a solid kawai-black button beside Call Now, so
 * the row now always renders (See the Sale alone when there is no phone).
 *
 * Content is the approved holiday offer only: 0% financing on every product
 * (verbatim client copy since kawai-store-clearance-banner, Dec 2, 2026),
 * under the client's "Factory demand immediate clearance" line (fix 2)
 * (holidayFinancing.heading, the same line the sale page prints) and contacting
 * the store. No rates, lender terms, rebates, SH-9 or lessons.
 *
 * Mounted on /store/[storeslug] only. It is not a carousel slide, and the
 * /holiday-sale-event pages never render it. Renders nothing after December
 * 31, 2026 23:59:59.
 */
export function HolidaySaleBanner({ storeslug, storefront, testMode = false, now }: HolidaySaleBannerProps) {
  if (holidayDaysUntilDeadline(now) <= 0) return null

  const store = toSaleStore(storefront ?? {}, storeslug)
  // "Kawai" is written out beside it, as in the earlier banner.
  const tel = telHref(store)
  const cleanedName = store.name.replace(/piano gallery/gi, '').replace(/kawai/gi, '').trim()

  return (
    <section
      className="relative isolate overflow-hidden border-y border-kawai-black/10 bg-kawai-pearl"
      aria-label="Holiday Sale Event"
      data-banner="holiday-sale"
    >
      <div className="mx-auto flex max-w-5xl flex-col items-center px-5 py-14 text-center sm:px-10 md:py-20">
        <p
          className="flex items-center gap-3 text-[0.72rem] font-semibold uppercase tracking-[0.32em] text-kawai-black/70"
          style={{ fontFamily: SANS }}
        >
          <span aria-hidden className="h-px w-8 bg-kawai-red" />
          {cleanedName ? `Kawai ${cleanedName} · Holiday Sale Event` : 'Holiday Sale Event'}
          <span aria-hidden className="h-px w-8 bg-kawai-red" />
        </p>

        {/* kawai-store-clearance-banner fix 2 (Chance, Dec 2, 2026): the
            client's clearance line, verbatim, as a small line over the
            financing heading. Not a heading. kawai-red-700 on pearl ~6.2:1. */}
        <p
          className="mt-7 text-[0.85rem] font-semibold uppercase tracking-[0.2em] text-kawai-red-700 sm:text-[0.95rem]"
          style={{ fontFamily: SANS }}
        >
          {CLEARANCE_LINE}
        </p>

        <h2
          className="mt-3 max-w-3xl text-balance leading-[1.02] text-kawai-black"
          style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 'clamp(2.3rem, 6.5vw, 4.6rem)' }}
        >
          {holidayFinancing.heading}
        </h2>

        <p
          className="mt-6 max-w-xl text-balance text-[clamp(1.15rem,2.6vw,1.5rem)] leading-snug text-kawai-black/85"
          style={{ fontFamily: DISPLAY, fontWeight: 700 }}
        >
          Contact the store and we&apos;ll help you find yours.
        </p>

        {/* kawai-store-factory-fresh (Kawai, Dec 2, 2026): "The "See the Sale"
            button is too small and easy to overlook" on phones. It is now a
            real button in the row beside Call Now: same height (min 48px),
            stacked full width on phones, side by side from sm. Call Now stays
            the solid red primary; See the Sale is solid kawai-black with white
            text (~17:1). The row always renders, since See the Sale shows even
            when the store has no phone. */}
        <div className="mt-9 flex w-full flex-col items-center">
          <StoreLeadProvider storeSlug={storeslug} testMode={testMode}>
            <div
              data-sale-cta="store-home-banner"
              className="flex w-full max-w-sm flex-col items-stretch gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-4"
            >
              {/* kawai-store-clearance-banner fix 4 (Mori, Kawai, via Chance,
                  Dec 2, 2026): "please remove "request inventory"". Call Now
                  only; the lead provider stays, but nothing opens it. */}
              {tel && (
                <SaleCallButton label={CALL_LABEL} tel={tel} placement="store-home-banner" primary />
              )}
              <Link
                href={holidaySaleHref(storeslug)}
                data-cta="see-the-sale"
                data-cta-placement="store-home-banner"
                className="group inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-kawai-black bg-kawai-black px-7 py-3 text-sm font-semibold text-white shadow-[0_14px_30px_-16px_var(--color-kawai-black)] transition duration-300 hover:-translate-y-0.5 hover:border-kawai-charcoal hover:bg-kawai-charcoal focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kawai-black"
                style={{ fontFamily: SANS }}
              >
                {SEE_SALE_LABEL}
                <ArrowRightIcon aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </StoreLeadProvider>
          <p className="mt-4 text-sm text-kawai-black/70" style={{ fontFamily: SANS }}>
            Sale event ends {PROGRAM_END}
          </p>
        </div>
      </div>
    </section>
  )
}
