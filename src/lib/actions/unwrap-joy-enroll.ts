'use server'

import { headers } from 'next/headers'
import { getStorefrontBySlugDirect, getMusicSchoolByStorefrontSlug } from '@/lib/payload/queries'
import { buildSignupSchema } from '@/lib/signup/schema'
import { denormalizeAnswers } from '@/lib/signup/answers'
import { buildSubmissionId } from '@/lib/signup/submission-id'
import { sendSignupNotification, sendLeadConfirmation } from '@/lib/signup/notify'
import { extractConfirmationLocation } from '@/lib/signup/confirmation-content'
import { buildSignupTags } from '@/lib/signup/shopify-tags'
import { syncSignupLeadToShopify } from '@/lib/signup/shopify'
import { siteTags } from '@/lib/shopify/site-tags'
import {
  BENEFITS,
  CAMPAIGN_SLUG,
  CAMPAIGN_TITLE,
  CANONICAL_URL,
  CORE,
  DIRECTOR_INBOX,
  OFFER_END_LABEL,
  QUESTIONS,
  SHOPIFY_TAGS,
  STORE_SLUG,
  isOfferLive,
} from '@/lib/campaigns/unwrap-joy/config'
import { planRecipients, sanitizeUtmTags } from '@/lib/campaigns/unwrap-joy/plan'

export type UnwrapJoyResult = { success: true } | { success: false; error: string }

/**
 * One "Unwrap the Joy of Music" enrollment request (kawai-unwrap-joy-music).
 *
 * The same building blocks as submitSignupCampaign, composed from a code-defined
 * campaign instead of a `signup-campaigns` document — so there is no CMS write,
 * no second public page at /store/dallas/signup/<slug>, and the client sends
 * nothing but its answers and UTM tags. Store, recipients and schema are all
 * fixed here, server-side.
 *
 * Notification, confirmation and Shopify sync are independent; each catches its
 * own failure. With LEAD_NOTIFY_TEST_INBOX set, both emails go only to that
 * inbox and the Shopify upsert is held, so QA never creates a real customer.
 */
export async function submitUnwrapJoyEnrollment(input: {
  values: Record<string, unknown>
  utmTags?: unknown
}): Promise<UnwrapJoyResult> {
  try {
    const raw = input.values ?? {}
    // Honeypot: report success so the bot learns nothing.
    if (typeof raw.company === 'string' && raw.company.trim() !== '') {
      return { success: true }
    }

    const parsed = buildSignupSchema(CORE, QUESTIONS).safeParse(raw)
    if (!parsed.success) {
      return { success: false, error: 'Please check the highlighted fields and try again.' }
    }

    const [storefront, school] = await Promise.all([
      getStorefrontBySlugDirect(STORE_SLUG),
      getMusicSchoolByStorefrontSlug(STORE_SLUG),
    ])
    const storePhone: string | null = storefront?.showroomInfo?.phone ?? null

    const values = parsed.data as Record<string, unknown>
    const utm = sanitizeUtmTags(input.utmTags)
    const live = isOfferLive(new Date())

    const answers = denormalizeAnswers(QUESTIONS, values)
    answers.push({
      name: 'offer',
      label: 'Offer',
      value: live ? `${CAMPAIGN_TITLE} — active (ends ${OFFER_END_LABEL})` : `After the ${OFFER_END_LABEL} end date`,
    })
    if (utm.length) answers.push({ name: 'attribution', label: 'Attribution', value: utm.join(', ') })

    const firstName = String(values.firstName ?? '')
    const lastName = String(values.lastName ?? '')
    const email = String(values.email ?? '')
    const phone = values.phone ? String(values.phone) : undefined
    const storeName: string = storefront?.locationName ?? 'Dallas'
    const submissionId = buildSubmissionId(CAMPAIGN_SLUG, email, answers)
    const testInbox = process.env.LEAD_NOTIFY_TEST_INBOX?.trim() || null
    const headerList = await headers()

    const notification = await sendSignupNotification({
      submissionId,
      campaignSlug: CAMPAIGN_SLUG,
      storeslug: STORE_SLUG,
      campaignTitle: CAMPAIGN_TITLE,
      storeName,
      firstName,
      lastName,
      email,
      phone,
      answers,
      sourceUrl: headerList.get('referer') ?? undefined,
      subjectTemplate: 'New enrollment request — Unwrap the Joy of Music ({{store}})',
      liveSendEnabled: true,
      recipients: planRecipients({
        storefrontEmail: storefront?.showroomInfo?.email ?? null,
        schoolEmail: school?.contactInfo?.schoolEmail ?? null,
        schoolContactEmail: school?.contactInfo?.email ?? null,
        testInbox,
      }),
    }).catch((error) => {
      console.error('[unwrap-joy] Notification dispatch failed:', error)
      return { status: 'failed' as const }
    })

    const confirmation = await sendLeadConfirmation({
      submissionId,
      to: testInbox ?? email,
      firstName,
      campaignTitle: CAMPAIGN_TITLE,
      storeName,
      eyebrow: 'Kawai Music School · Dallas',
      subject: 'We received your free trial lesson request',
      body: live
        ? `Thank you for your interest in Kawai Music School. Our music school team will contact you shortly to schedule your free trial lesson. This new-student offer is available to students who enroll by ${OFFER_END_LABEL}.`
        : 'Thank you for your interest in Kawai Music School. Our music school team will contact you shortly about lessons.',
      details: live
        ? { heading: "What's included", items: BENEFITS.map((b) => ({ label: b.title, value: b.detail })) }
        : null,
      location: extractConfirmationLocation(storefront, null),
      storefrontUrl: CANONICAL_URL,
      replyTo: DIRECTOR_INBOX,
      liveSendEnabled: true,
    }).catch((error) => {
      console.error('[unwrap-joy] Confirmation dispatch failed:', error)
      return { status: 'failed' as const }
    })

    const shopifyResult = testInbox
      ? { status: 'held' as const }
      : await syncSignupLeadToShopify({
          email,
          firstName,
          lastName,
          phone,
          tags: buildSignupTags([...SHOPIFY_TAGS, ...utm], CAMPAIGN_SLUG, STORE_SLUG, await siteTags()),
          acceptsMarketing: values.newsOptIn === true,
        }).catch((error) => {
          console.error('[unwrap-joy] Shopify dispatch failed:', error)
          return { status: 'failed' as const }
        })

    const notifyLost = notification.status === 'failed'
    const shopifyLost = shopifyResult.status !== 'synced'

    if (notifyLost && shopifyLost) {
      // Nothing is persisted by design (see submitSignupCampaign), so when no
      // channel accepted the lead this log line is the only copy left.
      console.error(
        '[unwrap-joy] UNDELIVERED — no channel accepted this submission. This log is the only copy:',
        JSON.stringify({ submissionId, firstName, lastName, email, phone, answers, submittedAt: new Date().toISOString() }),
      )
      return {
        success: false,
        error: storePhone
          ? `We couldn't send your request. Please call us at ${storePhone}.`
          : "We couldn't send your request. Please try again in a moment.",
      }
    }

    console.info(
      `[unwrap-joy] ${submissionId} notify=${notification.status} confirm=${confirmation.status} shopify=${shopifyResult.status}${shopifyResult.status === 'held' ? ' (HELD: LEAD_NOTIFY_TEST_INBOX set)' : ''}`,
    )
    return { success: true }
  } catch (error) {
    console.error('[unwrap-joy] Submission failed:', error)
    return { success: false, error: 'Something went wrong. Please try again.' }
  }
}
