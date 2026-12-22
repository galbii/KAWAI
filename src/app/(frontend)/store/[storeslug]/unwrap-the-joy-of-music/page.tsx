import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { interFullRange } from '@/app/fonts'
import { getStorefrontBySlugDirect, getMusicSchoolByStorefrontSlug } from '@/lib/payload/queries'
import { getSiteAlternates } from '@/lib/site-context'
import {
  CANONICAL_URL,
  CAMPAIGN_TITLE,
  OFFER_END_LABEL,
  PATH,
  PHOTOS,
  STORE_SLUG,
  isOfferLive,
} from '@/lib/campaigns/unwrap-joy/config'
import {
  Enroll,
  Faculty,
  Faq,
  FooterBand,
  Gifts,
  Hero,
  Instruments,
  Location,
  RibbonBand,
  Stage,
  StudentPricing,
} from '@/components/campaigns/unwrap-joy/Sections'

/**
 * Kawai Music School Dallas — "Unwrap the Joy of Music" new-student offer,
 * through January 6, 2027 (kawai-unwrap-joy-music, Dec 22, 2026). Replaces
 * /store/dallas/the-gift-of-music, which now 308s here (next.config.ts).
 *
 * Dallas only: one static param and dynamicParams off, so every other store
 * slug is a real 404. Static + hourly ISR; getSite() is deliberately not
 * called (it reads headers and would make the page dynamic), so the canonical
 * is always the US apex. Copy and routing live in lib/campaigns/unwrap-joy.
 */
export const revalidate = 3600
export const dynamicParams = false

interface Params {
  storeslug: string
}

export function generateStaticParams(): Params[] {
  return [{ storeslug: STORE_SLUG }]
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { storeslug } = await params
  if (storeslug !== STORE_SLUG) return {}
  const storefront = await getStorefrontBySlugDirect(storeslug)
  if (!storefront) return {}

  const title = `${CAMPAIGN_TITLE} | Kawai Music School Dallas`
  const description = `Piano, voice, violin, cello and guitar lessons at Kawai Music School Dallas. New students get a free trial lesson, no registration fee and no recital fee when they enroll by ${OFFER_END_LABEL}.`

  return {
    title,
    description,
    alternates: { canonical: CANONICAL_URL, languages: getSiteAlternates(PATH) },
    // Set in full: the store layout's openGraph is replaced, not merged.
    openGraph: {
      type: 'website',
      url: CANONICAL_URL,
      siteName: 'Kawai America',
      title,
      description,
      images: [{ url: PHOTOS.studio.src, width: PHOTOS.studio.width, height: PHOTOS.studio.height, alt: PHOTOS.studio.alt }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [PHOTOS.studio.src] },
  }
}

function brandedName(storefront: {
  locationName?: string | null
  showroomInfo?: { name?: string | null } | null
}): string {
  const name = storefront.locationName ?? storefront.showroomInfo?.name ?? 'Dallas'
  return /kawai/i.test(name) ? name : `Kawai ${name}`
}

export default async function UnwrapTheJoyOfMusicPage({ params }: { params: Promise<Params> }) {
  const { storeslug } = await params
  // Resolved before anything renders so a miss is a real 404, not a soft one.
  if (storeslug !== STORE_SLUG) notFound()
  const storefront = await getStorefrontBySlugDirect(storeslug)
  if (!storefront) notFound()

  const school = await getMusicSchoolByStorefrontSlug(storeslug)
  const offerLive = isOfferLive(new Date())
  const showroom = storefront.showroomInfo ?? {}
  // CLIENT TBD: the store line is used; the school's direct line
  // (school.contactInfo.schoolPhone) is a one-line swap if the client prefers it.
  const phone: string | null = showroom.phone ?? null
  const storeName = brandedName(storefront)

  return (
    // interFullRange: root Inter is declared 300–700, so 900 would clamp to 700.
    // Its className sets the font-family directly on this subtree.
    <div className={`${interFullRange.className} bg-kms-evergreen antialiased`}>
      <Hero offerLive={offerLive} phone={phone} />
      <RibbonBand offerLive={offerLive} />
      {offerLive ? <Gifts /> : null}
      <Instruments />
      <Stage />
      <StudentPricing storeName={storeName} />
      <Faculty faculty={school?.faculty ?? []} />
      <Enroll offerLive={offerLive} phone={phone} />
      <Location
        storeName={storeName}
        address={showroom.address ?? null}
        phone={phone}
        email={showroom.email ?? null}
        hours={storefront.hours ?? []}
      />
      <Faq offerLive={offerLive} storeName={storeName} />
      <FooterBand dealerName={storefront.locationName ?? 'Dallas'} />
    </div>
  )
}
