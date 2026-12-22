'use client'

import { useEffect, useRef, useState } from 'react'
import { useForm, type UseFormRegister } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { usePostHog } from 'posthog-js/react'
import { buildSignupSchema } from '@/lib/signup/schema'
import { SignupQuestionField } from '@/components/signup/SignupQuestionField'
import { SIGNUP_FORM_SUBMITTED } from '@/lib/signup/analytics'
import { getAllUTMTags } from '@/lib/shopify/utm-tracking'
import { submitUnwrapJoyEnrollment } from '@/lib/actions/unwrap-joy-enroll'
import { CAMPAIGN_SLUG, CORE, QUESTIONS, STORE_SLUG } from '@/lib/campaigns/unwrap-joy/config'

const CONTROL =
  'mt-1 w-full rounded border border-kawai-neutral bg-white px-3 py-2.5 text-sm text-kawai-black transition-colors focus:border-kawai-red focus:outline-none focus:ring-2 focus:ring-kawai-red/30 aria-[invalid=true]:border-kawai-red'
const LABEL = 'block text-xs font-semibold uppercase tracking-[0.12em] text-kawai-charcoal'
// kawai-red-700 on white is 6.5:1; the brand red is reserved for the button.
const ERROR = 'mt-1 text-xs font-medium text-kawai-red-700'

interface ContactFieldProps {
  name: 'firstName' | 'lastName' | 'email' | 'phone'
  label: string
  type?: string
  autoComplete: string
  error: string | null
  register: UseFormRegister<Record<string, unknown>>
}

function ContactField({ name, label, type = 'text', autoComplete, error, register }: ContactFieldProps) {
  const id = `uj-${name}`
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label} *
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        {...register(name)}
        className={CONTROL}
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className={ERROR}>
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * The enrollment request form (kawai-unwrap-joy-music).
 *
 * Validates with the same schema the server action derives, but the server
 * re-validates from its own fixed config — the browser never decides the
 * store, the recipients or the fields.
 *
 * Analytics: GTM `signup_form_submitted` (the trigger that fires the Meta lead
 * tag) WITHOUT `user_data` — no name, email or phone leaves for Meta from this
 * page. PostHog gets the campaign and instrument only.
 */
export function EnrollForm({ offerLive, phone }: { offerLive: boolean; phone: string | null }) {
  const posthog = usePostHog()
  const [serverError, setServerError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const successRef = useRef<HTMLDivElement>(null)

  const { register, handleSubmit, formState } = useForm<Record<string, unknown>>({
    resolver: zodResolver(buildSignupSchema(CORE, QUESTIONS) as never),
  })

  useEffect(() => {
    if (done) successRef.current?.focus()
  }, [done])

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null)
    const utmTags = getAllUTMTags()
    const result = await submitUnwrapJoyEnrollment({ values, utmTags })
    if (!result.success) {
      setServerError(result.error)
      return
    }

    // A honeypot hit also "succeeds"; it is not a lead, so it is not counted.
    const bot = typeof values.company === 'string' && values.company.trim() !== ''
    if (!bot) {
      const w = window as Window & { dataLayer?: unknown[] }
      w.dataLayer = w.dataLayer ?? []
      w.dataLayer.push({
        event: SIGNUP_FORM_SUBMITTED,
        event_category: 'signup',
        event_label: CAMPAIGN_SLUG,
        signup_store: STORE_SLUG,
      })
      posthog?.capture('music_school_enrollment_submitted', {
        campaign: CAMPAIGN_SLUG,
        instrument: typeof values.instrument === 'string' ? values.instrument : null,
      })
    }
    setDone(true)
  })

  if (done) {
    return (
      <div
        ref={successRef}
        tabIndex={-1}
        role="status"
        className="rounded-sm py-6 text-center focus:outline-none"
      >
        <span
          aria-hidden="true"
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-kms-evergreen text-kms-gold"
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h3 className="mt-5 text-2xl font-black uppercase tracking-tight text-kms-evergreen">
          Request received
        </h3>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-kawai-charcoal">
          {offerLive
            ? 'Thank you! Our music school team will contact you shortly to schedule your free trial lesson. A confirmation is on its way to your inbox.'
            : 'Thank you! Our music school team will contact you shortly about lessons. A confirmation is on its way to your inbox.'}
        </p>
        {phone ? (
          <p className="mt-4 text-sm text-kawai-charcoal">
            Questions now?{' '}
            <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="font-semibold text-kms-evergreen underline underline-offset-2">
              {phone}
            </a>
          </p>
        ) : null}
      </div>
    )
  }

  const err = (name: string) => {
    const e = formState.errors[name]
    return e ? String(e.message) : null
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4" aria-label="Enrollment request">
      {/* Honeypot: off-screen, out of the tab order and hidden from assistive
          tech, so only an automated filler populates it. */}
      <div aria-hidden="true" className="absolute left-[-9999px] top-auto h-px w-px overflow-hidden">
        <label htmlFor="uj-company">Company</label>
        <input id="uj-company" type="text" tabIndex={-1} autoComplete="off" {...register('company')} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <ContactField name="firstName" label="Parent / your first name" autoComplete="given-name" error={err('firstName')} register={register} />
        <ContactField name="lastName" label="Last name" autoComplete="family-name" error={err('lastName')} register={register} />
        <ContactField name="email" label="Email" type="email" autoComplete="email" error={err('email')} register={register} />
        <ContactField name="phone" label="Phone" type="tel" autoComplete="tel" error={err('phone')} register={register} />
      </div>

      <div className="space-y-4 border-t border-kawai-neutral/70 pt-4">
        {QUESTIONS.map((q) => (
          <SignupQuestionField key={q.name} question={q} register={register} error={formState.errors[q.name] as never} />
        ))}
      </div>

      {serverError ? (
        <p role="alert" className="rounded bg-kawai-red-50 px-3 py-2 text-sm font-medium text-kawai-red-700">
          {serverError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={formState.isSubmitting}
        className="flex w-full items-center justify-center gap-2 rounded-sm bg-kawai-red px-5 py-4 text-sm font-black uppercase tracking-[0.14em] text-white transition-[background-color,transform] duration-150 hover:bg-[#C7161F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-kms-evergreen active:scale-[0.99] disabled:opacity-60"
      >
        {formState.isSubmitting ? 'Sending…' : offerLive ? 'Book my free trial lesson' : 'Ask about lessons'}
      </button>

      <p className="text-center text-xs leading-snug text-kawai-charcoal/80">
        We use your details only to arrange lessons. * Required
      </p>
    </form>
  )
}
