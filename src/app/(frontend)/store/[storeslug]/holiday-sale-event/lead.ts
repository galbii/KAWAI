import type { LeadCampaignConfig, LeadCampaignCopy } from '@/components/campaign-lead'
import { leadCampaign } from '@/app/(frontend)/fall-financing/_components/lead-campaign'
import { HOLIDAY_LEAD_TAG, VISIT_LABEL } from './labels'
import { notifyHolidayStoreLead } from './notify-store-lead'

/** Added to every holiday-sale-event lead in Shopify, on top of the national tags. Defined in labels.ts. */
export { HOLIDAY_LEAD_TAG }

/**
 * The dialog's words since kawai-holiday-sale-visit-modal v2 (Chance, Dec 9,
 * 2026): the store close's "Schedule a Visit" opens it where the Calendly
 * link was, so it asks for a showroom visit, not pricing and inventory. No
 * financing figures. The consent line and the fields stay the national ones
 * (same HubSpot form). Store-agnostic on purpose: the page already names the
 * store, and the store map (store-inbox.ts, with its inboxes) stays
 * server-side.
 */
export const STORE_VISIT_COPY: LeadCampaignCopy = {
  ...leadCampaign.copy,
  eyebrow: 'Holiday Sale Event',
  headline: 'Schedule a visit',
  body: "Tell us a little about what you're looking for, and the showroom team will reach out to set up a time for your visit.",
  submitLabel: 'Request a Visit',
  openLabel: VISIT_LABEL,
  successTitle: 'Visit request received.',
  successBody: 'Thanks — the showroom team will be in touch soon to set up your visit.',
}

/**
 * The store landing's lead form: the national /fall-financing enquiry,
 * reused (kawai-holiday-financing-landing v2, Nov 19, 2026).
 *
 * Same HubSpot portal and form GUID, same fields, consent and confirmation,
 * same `source`. What changes, none of it a form:
 *
 * - `formName` gains the store slug. It is only the analytics `event_label`
 *   and HubSpot `pageName`, so leads from each store page can be told apart
 *   in reporting while landing in the one form. It keeps the national prefix,
 *   so anything filtering on `fall_financing_enquiry` still matches.
 * - `copy` is the visit wording above (`STORE_VISIT_COPY`); its `openLabel` is
 *   the close's button, "Schedule a Visit" (was "Request Inventory", removed
 *   from the page Dec 2, 2026).
 * - Routing and tags (Chance, Nov 19, 2026: "it should just send to the
 *   correct inbox, add to shopify and tag holiday-2026-lead"): every lead goes
 *   to this page's store inbox with a confirmation to the customer
 *   (`notifyHolidayStoreLead`, server-side; only the slug crosses the wire),
 *   and the Shopify customer gets `holiday-2026-lead` beside the national tags.
 */
export function storeLeadCampaign(storeSlug: string): LeadCampaignConfig {
  const slug = storeSlug.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
  return {
    ...leadCampaign,
    formName: `${leadCampaign.formName}_store_${slug}`,
    copy: STORE_VISIT_COPY,
    shopifyTags: [...leadCampaign.shopifyTags, HOLIDAY_LEAD_TAG],
    notifyLead: (values) => notifyHolidayStoreLead(values, storeSlug, leadCampaign.source),
    // kawai-lead-rsm-holiday v2: HubSpot `rsm` / Shopify `rsm-*` = this store ("Kawai Dallas").
    storeSlug,
  }
}
