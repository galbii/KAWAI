import Image from 'next/image'
import Link from 'next/link'
import { KawaiLogo } from '@/components/ui/kawai-logo'
import { cn } from '@/lib/utils'
import {
  BENEFITS,
  HERO_INCENTIVES,
  INSTRUMENTS,
  OFFER_END_LABEL,
  OFFER_END_SHORT,
  PHOTOS,
  STORE_SLUG,
} from '@/lib/campaigns/unwrap-joy/config'
import { Bow, GiftTag, Snowfall, StringLights } from './Decor'
import { EnrollForm } from './EnrollForm'

/**
 * "Unwrap the Joy of Music" page sections — Direction C "Holiday recital":
 * evergreen ground, cream type, gold accents, red ribbon, Inter 900 uppercase.
 *
 * Contrast rules held throughout: text never sits on a photo without a solid
 * panel; brand red is a fill (button, ribbon) or decoration on dark, never text;
 * the form is a white card.
 */

const WRAP = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-10'
const EYEBROW = 'text-xs font-bold uppercase tracking-[0.3em] text-kms-gold'
// Size before leading: tailwind-merge drops a leading-* that precedes a text-* size.
const H2 = 'font-black uppercase tracking-[-0.02em] text-kms-cream text-[clamp(2.25rem,6vw,4.25rem)] leading-[0.92]'
const BODY = 'text-base leading-relaxed text-kms-cream/85 sm:text-lg'
const CTA =
  'inline-flex items-center justify-center rounded-sm bg-kawai-red px-7 py-4 text-sm font-black uppercase tracking-[0.14em] text-white shadow-[0_14px_30px_-12px_rgba(225,25,34,0.7)] transition-[background-color,transform] duration-150 hover:bg-[#C7161F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-kms-gold active:scale-[0.99]'
const LINK_ON_DARK =
  'font-semibold text-kms-cream underline decoration-kms-gold decoration-2 underline-offset-4 hover:text-kms-gold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kms-gold'

export function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-center gap-3', EYEBROW, className)}>
      <span aria-hidden="true" className="block h-px w-8 bg-kms-gold" />
      {children}
    </p>
  )
}

function Check({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className={className} fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M4 10.5l3.5 3.5L16 5.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ------------------------------------------------------------------ hero */

export function Hero({ offerLive, phone }: { offerLive: boolean; phone: string | null }) {
  return (
    <section aria-labelledby="uj-title" className="relative isolate overflow-hidden bg-kms-evergreen">
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_30%,rgba(217,201,138,0.16),transparent_55%),radial-gradient(ellipse_at_10%_100%,rgba(225,25,34,0.12),transparent_50%)]"
      />
      <Snowfall className="-z-10" />

      <div className={cn(WRAP, 'grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:pb-28 lg:pt-20')}>
        <div>
          <Eyebrow>Kawai Music School · Dallas</Eyebrow>
          <h1
            id="uj-title"
            className="mt-6 font-black uppercase leading-[0.86] tracking-[-0.035em] text-kms-cream text-[clamp(3.25rem,11vw,7.25rem)]"
          >
            <span className="block">Unwrap</span>{' '}
            <span className="block">
              the <span className="text-kms-gold">Joy</span>
            </span>{' '}
            <span className="block">of Music</span>
          </h1>
          <p className={cn(BODY, 'mt-7 max-w-xl')}>
            Piano, voice, violin, cello and guitar lessons for new students.
          </p>

          {offerLive ? (
            <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="New student incentives">
              {HERO_INCENTIVES.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-2 rounded-full border border-kms-gold/50 bg-kms-evergreen-lift px-4 py-2 text-xs font-bold uppercase tracking-[0.14em] text-kms-cream"
                >
                  <Check className="h-4 w-4 text-kms-gold" />
                  {item}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-8 inline-block border-l-2 border-kms-gold pl-4 text-sm font-semibold text-kms-cream">
              This holiday offer ended {OFFER_END_LABEL}. Lessons are still enrolling — ask us about them.
            </p>
          )}

          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-5">
            <a href="#enroll" className={CTA}>
              {offerLive ? 'Book your free trial lesson' : 'Ask about lessons'}
            </a>
            {phone ? (
              <p className="text-sm text-kms-cream/85">
                or call <a href={telHref(phone)} className={LINK_ON_DARK}>{phone}</a>
              </p>
            ) : null}
          </div>
        </div>

        {/* The photo, wrapped like a present. No text sits on it except the
            gift tag, which carries its own solid cream ground. */}
        <div className="relative mx-auto w-full max-w-xl lg:max-w-none">
          <div className="relative aspect-[3/2] overflow-hidden rounded-sm shadow-[0_40px_80px_-30px_rgba(0,0,0,0.8)] ring-1 ring-kms-gold/40 lg:aspect-[4/5]">
            <Image
              src={PHOTOS.studio.src}
              alt={PHOTOS.studio.alt}
              fill
              priority
              sizes="(min-width: 1024px) 45vw, (min-width: 640px) 576px, 100vw"
              className="object-cover object-[60%_50%]"
            />
            <span aria-hidden="true" className="absolute inset-y-0 left-[18%] w-4 bg-kawai-red shadow-[2px_0_10px_rgba(0,0,0,0.35)] sm:w-5" />
            <span aria-hidden="true" className="absolute inset-x-0 top-[22%] h-4 bg-kawai-red shadow-[0_2px_10px_rgba(0,0,0,0.35)] sm:h-5" />
          </div>
          <Bow className="absolute left-[18%] top-[22%] w-24 -translate-x-[46%] -translate-y-[58%] drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)] sm:w-32 lg:w-44" />
          {offerLive ? (
            <GiftTag label={`Ends ${OFFER_END_SHORT}`} className="absolute -bottom-5 right-3 -rotate-3 sm:right-6" />
          ) : null}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------- ribbon band */

export function RibbonBand({ offerLive }: { offerLive: boolean }) {
  return (
    <div className="relative bg-kawai-red text-white shadow-[inset_0_5px_0_#B3141B,inset_0_-5px_0_#B3141B]">
      <Bow className="absolute -top-7 left-1/2 hidden w-24 -translate-x-1/2 drop-shadow-[0_6px_10px_rgba(0,0,0,0.4)] md:left-10 md:block md:translate-x-0" />
      <p className={cn(WRAP, 'py-5 text-center text-xs font-black uppercase tracking-[0.22em] sm:text-sm md:pl-40 md:text-left lg:pl-44')}>
        {offerLive ? (
          <>
            New student enrollment <span aria-hidden="true">·</span> Offer ends {OFFER_END_LABEL}
          </>
        ) : (
          <>Kawai Music School Dallas <span aria-hidden="true">·</span> Now enrolling</>
        )}
      </p>
    </div>
  )
}

/* -------------------------------------------------------- enrollment gifts */

/** The two fee waivers and the trial lesson: the offer itself. */
export function Gifts() {
  const gifts = BENEFITS.filter((b) => (HERO_INCENTIVES as readonly string[]).includes(b.title))
  return (
    <section aria-labelledby="uj-gifts" className="bg-kms-evergreen py-20 sm:py-28">
      <div className={WRAP}>
        <Eyebrow>For new students</Eyebrow>
        <h2 id="uj-gifts" className={cn(H2, 'mt-5 max-w-3xl')}>
          Your enrollment gifts
        </h2>
        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {gifts.map((gift, i) => (
            <li
              key={gift.title}
              className="relative rounded-sm bg-kms-evergreen-lift px-7 pb-9 pt-14 ring-1 ring-kms-gold/25"
            >
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-2 rounded-t-sm bg-kawai-red" />
              <span aria-hidden="true" className="absolute bottom-0 right-10 top-0 w-2 bg-kawai-red/90" />
              <Bow className="absolute right-11 top-1 w-20 -translate-y-1/2 translate-x-1/2 drop-shadow-[0_4px_6px_rgba(0,0,0,0.4)]" />
              <p aria-hidden="true" className="text-5xl font-black leading-none text-kms-gold">
                0{i + 1}
              </p>
              <h3 className="mt-6 pr-12 text-2xl font-black uppercase leading-tight tracking-[-0.01em] text-kms-cream">
                {gift.title}
              </h3>
              <p className="mt-3 pr-12 text-sm leading-relaxed text-kms-cream/80">{gift.detail}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-kms-cream/75">
          For new students who enroll by {OFFER_END_LABEL}.
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------ instruments */

export function Instruments() {
  return (
    <section aria-labelledby="uj-instruments" className="bg-kms-evergreen-lift py-20 sm:py-28">
      <div className={WRAP}>
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <Eyebrow>Lessons in</Eyebrow>
            <h2 id="uj-instruments" className={cn(H2, 'mt-5')}>
              Choose your instrument
            </h2>
            <p className={cn(BODY, 'mt-6 max-w-md')}>
              Five instruments for new students at Kawai Music School Dallas. Not sure yet? Tell us
              and we will help you choose.
            </p>
          </div>
          <ul className="border-t border-kms-gold/30">
            {INSTRUMENTS.map((name, i) => (
              <li
                key={name}
                className="flex items-baseline justify-between gap-6 border-b border-kms-gold/30 py-3 sm:py-4"
              >
                <span
                  className={cn(
                    'font-black uppercase tracking-[-0.025em] text-[clamp(2.5rem,8vw,5rem)] leading-none',
                    i % 2 === 0 ? 'text-kms-cream' : 'text-kms-gold',
                  )}
                >
                  {name}
                </span>
                <span aria-hidden="true" className="text-sm font-bold tabular-nums tracking-[0.2em] text-kms-gold">
                  0{i + 1}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------- the stage */

/**
 * The competition stage photo. Its top ~28% is a sponsor banner, so the frame
 * is a fixed 2:1 at every width with the image anchored to the bottom: cover
 * then scales by width and the visible slice always starts a third of the way
 * down, below the banner. Do not change the aspect ratio without re-checking.
 */
export function Stage() {
  return (
    <section aria-labelledby="uj-stage" className="bg-kms-evergreen pb-20 pt-20 sm:pb-32 sm:pt-28">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-10">
        <div className="relative">
          <div className="relative aspect-[2/1] overflow-hidden rounded-sm ring-1 ring-kms-gold/30">
            <Image
              src={PHOTOS.stage.src}
              alt={PHOTOS.stage.alt}
              fill
              sizes="(min-width: 1152px) 1072px, 100vw"
              className="object-cover object-bottom"
            />
            <StringLights className="absolute inset-x-0 top-0 h-auto w-full" />
          </div>
          <div className="relative mx-3 -mt-6 bg-kms-evergreen p-7 ring-1 ring-kms-gold/30 sm:mx-8 sm:p-10 md:absolute md:-bottom-16 md:left-10 md:mx-0 md:mt-0 md:max-w-md">
            <Eyebrow>Competitions</Eyebrow>
            <h2 id="uj-stage" className={cn(H2, 'mt-4 text-[clamp(2rem,5vw,3.25rem)] leading-[0.92]')}>
              Your stage is waiting
            </h2>
            <p className="mt-4 text-base leading-relaxed text-kms-cream/85">
              Opportunities to participate in Kawai Music School competitions.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------- student pricing */

export function StudentPricing({ storeName }: { storeName: string }) {
  return (
    <section aria-labelledby="uj-pricing" className="relative overflow-hidden bg-kms-cream py-20 sm:py-24">
      <span aria-hidden="true" className="absolute inset-y-0 right-[12%] hidden w-5 bg-kawai-red lg:block" />
      <Bow className="absolute right-[12%] top-1/2 hidden w-40 -translate-y-1/2 translate-x-[calc(50%-10px)] drop-shadow-[0_6px_10px_rgba(0,0,0,0.25)] lg:block" />
      <div className={cn(WRAP, 'relative')}>
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 text-xs font-bold uppercase tracking-[0.3em] text-kms-evergreen">
            <span aria-hidden="true" className="block h-px w-8 bg-kms-evergreen" />
            For Kawai Music School students
          </p>
          <h2
            id="uj-pricing"
            className="mt-5 font-black uppercase leading-[0.92] tracking-[-0.02em] text-kms-evergreen text-[clamp(2rem,5vw,3.5rem)]"
          >
            Special piano pricing
          </h2>
          <p className="mt-6 text-lg leading-relaxed text-kms-evergreen/90">
            Special piano purchase pricing exclusively for Kawai Music School students. Ask the{' '}
            {storeName} showroom for details.
          </p>
          <Link
            href={`/store/${STORE_SLUG}`}
            className="mt-8 inline-flex items-center gap-2 rounded-sm border-2 border-kms-evergreen px-6 py-3 text-sm font-black uppercase tracking-[0.14em] text-kms-evergreen transition-colors hover:bg-kms-evergreen hover:text-kms-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kms-evergreen"
          >
            Visit the {storeName} showroom
          </Link>
        </div>
      </div>
    </section>
  )
}

/* --------------------------------------------------------------- faculty */

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? '')
    .join('')
    .toUpperCase()
}

interface FacultyMember {
  id?: string | null
  name?: string | null
  title?: string | null
  role?: string | null
  photo?: { url?: string | null } | string | null
}

export function Faculty({ faculty }: { faculty: FacultyMember[] }) {
  const people = faculty.filter((p) => p.name).slice(0, 8)
  if (!people.length) return null

  return (
    <section aria-labelledby="uj-faculty" className="bg-kms-evergreen pb-20 pt-24 sm:pb-28 sm:pt-32">
      <div className={WRAP}>
        <Eyebrow>Kawai Music School Dallas</Eyebrow>
        <h2 id="uj-faculty" className={cn(H2, 'mt-5')}>
          Meet the faculty
        </h2>
        <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
          {people.map((person, i) => {
            const photo = typeof person.photo === 'object' && person.photo?.url ? person.photo.url : null
            return (
              <li key={person.id ?? i} className="text-center">
                {photo ? (
                  <Image
                    src={photo}
                    alt=""
                    width={160}
                    height={160}
                    className="mx-auto h-28 w-28 rounded-full object-cover ring-2 ring-kms-gold/60 ring-offset-4 ring-offset-kms-evergreen sm:h-32 sm:w-32"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="mx-auto flex h-28 w-28 items-center justify-center rounded-full bg-kms-evergreen-lift text-2xl font-black tracking-[0.06em] text-kms-gold ring-2 ring-kms-gold/60 ring-offset-4 ring-offset-kms-evergreen sm:h-32 sm:w-32"
                  >
                    {initials(person.name ?? '')}
                  </span>
                )}
                {/* Names are not headings: a roster of h3s wrecks heading navigation. */}
                <p className="mt-5 font-bold uppercase tracking-[0.06em] text-kms-cream">{person.name}</p>
                {person.title || person.role ? (
                  <p className="mt-1 text-sm text-kms-cream/75">{person.title ?? person.role}</p>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------- enrollment */

export function Enroll({ offerLive, phone }: { offerLive: boolean; phone: string | null }) {
  return (
    <section
      id="enroll"
      aria-labelledby="uj-enroll"
      className="relative isolate scroll-mt-24 overflow-hidden bg-kms-evergreen-lift py-20 sm:py-28"
    >
      <Snowfall className="-z-10" />
      <div className={cn(WRAP, 'grid gap-12 lg:grid-cols-[5fr_7fr] lg:gap-16')}>
        <div className="lg:pt-6">
          <Eyebrow>{offerLive ? `Enroll by ${OFFER_END_SHORT}` : 'Kawai Music School Dallas'}</Eyebrow>
          <h2 id="uj-enroll" className={cn(H2, 'mt-5')}>
            {offerLive ? 'Book your free trial lesson' : 'Ask about lessons'}
          </h2>
          <p className={cn(BODY, 'mt-6 max-w-md')}>
            {offerLive
              ? 'Tell us a little about the student and our music school team will contact you to schedule a free trial lesson.'
              : 'Tell us a little about the student and our music school team will contact you about lessons.'}
          </p>
          {offerLive ? (
            <ul className="mt-8 space-y-3">
              {BENEFITS.slice(1).map((b) => (
                <li key={b.title} className="flex items-start gap-3 text-sm font-semibold text-kms-cream">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-kms-gold" />
                  {b.title}
                </li>
              ))}
            </ul>
          ) : null}
          {phone ? (
            <p className="mt-8 text-sm text-kms-cream/85">
              Prefer to talk? Call <a href={telHref(phone)} className={LINK_ON_DARK}>{phone}</a>
            </p>
          ) : null}
        </div>

        <div className="relative">
          <div className="relative rounded-sm bg-white px-5 pb-7 pt-12 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.75)] sm:px-9 sm:pb-9">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 h-3 bg-kawai-red" />
            <Bow className="absolute left-1/2 top-0 w-24 -translate-x-1/2 -translate-y-[45%] drop-shadow-[0_4px_6px_rgba(0,0,0,0.3)] sm:w-28" />
            <EnrollForm offerLive={offerLive} phone={phone} />
          </div>
          {offerLive ? (
            <GiftTag label={`Ends ${OFFER_END_SHORT}`} className="absolute -top-4 right-2 rotate-3 sm:right-6" />
          ) : null}
        </div>
      </div>
    </section>
  )
}

/* -------------------------------------------------------------- location */

interface HoursRow {
  id?: string | null
  day?: string | null
  time?: string | null
}

export function Location({
  storeName,
  address,
  phone,
  email,
  hours,
}: {
  storeName: string
  address: string | null
  phone: string | null
  email: string | null
  hours: HoursRow[]
}) {
  const mapsKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY
  const embedSrc =
    address && mapsKey
      ? `https://www.google.com/maps/embed/v1/place?key=${mapsKey}&q=${encodeURIComponent(address)}&zoom=15`
      : null
  const directions = address
    ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
    : null
  const rows = hours.filter((h) => h.day && h.time)

  return (
    <section aria-labelledby="uj-location" className="bg-kms-evergreen py-20 sm:py-28">
      <div className={cn(WRAP, 'grid gap-12 lg:grid-cols-2 lg:gap-16')}>
        <div>
          <Eyebrow>Where lessons happen</Eyebrow>
          <h2 id="uj-location" className={cn(H2, 'mt-5')}>
            Visit {storeName}
          </h2>
          {address ? (
            <address className="mt-8 whitespace-pre-line text-lg not-italic leading-relaxed text-kms-cream">
              {address}
            </address>
          ) : null}
          <div className="mt-5 space-y-2 text-base">
            {phone ? (
              <p>
                <a href={telHref(phone)} className={LINK_ON_DARK}>{phone}</a>
              </p>
            ) : null}
            {email ? (
              <p>
                <a href={`mailto:${email}`} className={LINK_ON_DARK}>{email}</a>
              </p>
            ) : null}
          </div>
          {directions ? (
            <a
              href={directions}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-2 rounded-sm border-2 border-kms-gold px-6 py-3 text-sm font-black uppercase tracking-[0.14em] text-kms-cream transition-colors hover:bg-kms-gold hover:text-kms-evergreen focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kms-gold"
            >
              Get directions
              <span className="sr-only">(opens in a new tab)</span>
            </a>
          ) : null}
          {rows.length ? (
            <>
              <p className={cn(EYEBROW, 'mt-10')}>Opening hours</p>
              <dl className="mt-3 max-w-md divide-y divide-kms-gold/20 border-y border-kms-gold/20 text-sm">
                {rows.map((row, i) => (
                  <div key={row.id ?? i} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-kms-cream/80">{row.day}</dt>
                    <dd className="font-semibold tabular-nums text-kms-cream">{row.time}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : null}
        </div>
        {embedSrc ? (
          <div className="self-start overflow-hidden rounded-sm ring-1 ring-kms-gold/30 lg:sticky lg:top-28">
            <iframe
              src={embedSrc}
              title={`Map showing ${storeName} at ${address}`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block aspect-[4/3] w-full border-0"
            />
          </div>
        ) : null}
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------- FAQ */

export function Faq({ offerLive, storeName }: { offerLive: boolean; storeName: string }) {
  const items: { q: string; a: string }[] = [
    {
      q: 'Who can enroll?',
      a: 'Children and adults who are new to Kawai Music School Dallas.',
    },
    {
      q: 'Which instruments are offered?',
      a: 'Piano, voice, violin, cello and guitar.',
    },
    offerLive
      ? {
          q: 'When does the offer end?',
          a: `The free trial lesson, no registration fee and no recital fee are for new students who enroll by ${OFFER_END_LABEL}.`,
        }
      : {
          q: 'Is the holiday offer still available?',
          a: `The holiday offer ended ${OFFER_END_LABEL}. Lessons are still enrolling — send us a request and we will be in touch.`,
        },
    {
      q: 'How do I book?',
      a: `Send the enrollment request above, or call the ${storeName} showroom. Our music school team will contact you to schedule.`,
    },
  ]

  return (
    <section aria-labelledby="uj-faq" className="bg-kms-evergreen-lift py-20 sm:py-24">
      <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
        <Eyebrow>Good to know</Eyebrow>
        <h2 id="uj-faq" className={cn(H2, 'mt-5 text-[clamp(2rem,5vw,3.25rem)] leading-[0.92]')}>
          Questions
        </h2>
        <div className="mt-10 border-t border-kms-gold/30">
          {items.map((item) => (
            <details key={item.q} className="group border-b border-kms-gold/30">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-lg font-bold text-kms-cream focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kms-gold [&::-webkit-details-marker]:hidden">
                {item.q}
                <span aria-hidden="true" className="text-2xl font-light text-kms-gold transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="pb-6 pr-10 text-base leading-relaxed text-kms-cream/85">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------- footer band */

/**
 * Cream band with the two lockups. The KMS PNG is red-on-transparent and only
 * works on a light ground (CSS invert fringes its curves), hence cream.
 */
export function FooterBand({ dealerName }: { dealerName: string }) {
  return (
    <div className="border-t-4 border-kawai-red bg-kms-cream">
      <div className={cn(WRAP, 'flex flex-col items-center justify-center gap-6 py-10 sm:flex-row sm:gap-10')}>
        <Image
          src="/images/kms/KMS Logo.png"
          alt="Kawai Music School"
          width={1430}
          height={128}
          className="h-6 w-auto sm:h-7"
        />
        <span aria-hidden="true" className="h-px w-16 bg-kawai-charcoal/30 sm:h-10 sm:w-px" />
        {/* KawaiLogo's sub-label is gray-500, which is 4.3:1 on cream; darken
            it to gray-600 here rather than change the shared header logo. */}
        <div className="[&_.text-gray-500]:text-gray-600">
          <KawaiLogo theme="light" size="sm" animated={false} dealerName={dealerName} homeUrl={`/store/${STORE_SLUG}`} />
        </div>
      </div>
    </div>
  )
}
