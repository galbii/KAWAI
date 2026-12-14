import type { Metadata } from 'next'
import Link from 'next/link'
import { getSiteAlternates } from '@/lib/site-context'
import { TechnicianApplicationForm } from './_components/TechnicianApplicationForm'

export const revalidate = 86400

const PATH = '/technical-support-division/become-a-technician'
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://kawaius.com'

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Become an Authorized Kawai Service Technician | Kawai Technical Support',
    description:
      'Apply to become an authorized Kawai service technician. Submit your application and Kawai Technical Services will review it and contact you.',
    alternates: {
      canonical: PATH,
      languages: getSiteAlternates(PATH),
    },
  }
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Support Center',
          item: `${siteUrl}/technical-support-division`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Become an Authorized Kawai Service Technician',
          item: `${siteUrl}${PATH}`,
        },
      ],
    },
  ],
}

export default function BecomeATechnicianPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen bg-white">
        {/* Hero — same frame as /technical-support-division/request */}
        <section className="relative bg-white pt-40 pb-16 md:pt-52 md:pb-24 overflow-hidden border-b border-black/[0.06]">
          <div aria-hidden className="absolute inset-0 flex items-end justify-end pointer-events-none select-none overflow-hidden">
            <span className="text-[22vw] font-bold leading-none text-kawai-black/[0.03] font-[family-name:var(--font-brand-sans)] translate-y-[15%] translate-x-[5%]">
              TSD
            </span>
          </div>

          <div className="relative max-w-screen-2xl mx-auto px-6 md:px-16 xl:px-24">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-12">
              <div className="h-px w-10 bg-kawai-red" />
              <Link
                href="/technical-support-division"
                className="inline-flex items-center gap-2 text-kawai-red hover:text-kawai-red/70 transition-colors duration-200 text-[10px] tracking-[0.5em] uppercase font-semibold font-[family-name:var(--font-brand-sans)]"
              >
                Support Center
              </Link>
              <span aria-hidden className="text-kawai-black/20 text-[10px] font-[family-name:var(--font-brand-sans)]">/</span>
              <p className="text-[10px] text-kawai-black/60 tracking-[0.5em] uppercase font-semibold font-[family-name:var(--font-brand-sans)]">
                Technician Application
              </p>
            </nav>

            <h1 className="font-[family-name:var(--font-brand-serif)] font-light text-5xl md:text-7xl xl:text-[6rem] text-kawai-black leading-[0.95] tracking-tight max-w-5xl">
              Become an Authorized Kawai Service Technician
            </h1>
          </div>
        </section>

        {/* HubSpot form */}
        <section className="bg-white py-16 md:py-24">
          <div className="max-w-3xl mx-auto px-6 md:px-10">
            <TechnicianApplicationForm />
          </div>
        </section>
      </div>
    </>
  )
}
