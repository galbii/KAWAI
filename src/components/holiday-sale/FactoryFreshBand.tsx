import { DISPLAY } from '@/components/sale-template/tokens'

/**
 * The four Kawai Piano Gallery stores that carry the band (kawai-store-factory-fresh,
 * Dec 2, 2026: the user chose all four store homepages, not Dallas only).
 * Same slugs as the holiday sale's store map (HOLIDAY_STORES in
 * store/[storeslug]/holiday-sale-event/store-inbox.ts).
 */
export const FACTORY_FRESH_STORES = ['dallas', 'houston', 'st-louis', 'denver'] as const

/** The client's copy, in their casing. */
export const FACTORY_FRESH_COPY = 'Factory Direct, Factory Fresh'

export const showsFactoryFresh = (storeslug: string): boolean =>
  (FACTORY_FRESH_STORES as readonly string[]).includes(storeslug.trim().toLowerCase())

/**
 * "Factory Direct, Factory Fresh" at the top of the store homepage
 * (kawai-store-factory-fresh, Kawai, Dec 2, 2026: "displayed much more
 * prominently at the top of the KPG Dallas homepage ... one of the first
 * things customers see").
 *
 * Directly under the black clearance strip, above the news carousel. Permanent:
 * not tied to the holiday deadline. A compact pearl band in the holiday display
 * serif (Fraunces 900): kawai-black on pearl ~16:1, and "Factory Fresh" in
 * kawai-red on pearl ~4.6:1 (large bold text, AA needs 3:1). On phones the two
 * phrases stack on two lines; from `sm` up they share one.
 *
 * A plain <p>, never a heading, so the page keeps its single sr-only h1.
 * Server-safe: no hooks, no 'use client'. Renders nothing for other storefronts.
 */
export function FactoryFreshBand({ storeslug }: { storeslug: string }) {
  if (!showsFactoryFresh(storeslug)) return null
  return (
    <div data-band="factory-fresh" className="border-b border-kawai-black/10 bg-kawai-pearl px-5 py-5 sm:px-10 sm:py-7">
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-4 sm:gap-6">
        <span aria-hidden className="hidden h-[3px] w-10 shrink-0 bg-kawai-red sm:block md:w-16" />
        <p
          className="text-balance text-center leading-[1.02] tracking-[-0.01em] text-kawai-black"
          style={{ fontFamily: DISPLAY, fontWeight: 900, fontSize: 'clamp(2rem, 7vw, 4rem)' }}
        >
          <span className="block sm:inline">Factory Direct,</span>{' '}
          <span className="block text-kawai-red sm:inline">Factory Fresh</span>
        </p>
        <span aria-hidden className="hidden h-[3px] w-10 shrink-0 bg-kawai-red sm:block md:w-16" />
      </div>
    </div>
  )
}
