/**
 * The holiday page's financing spread (kawai-holiday-sale-page-edits v2,
 * Chance, voice 4:44–4:46 PM PT Nov 20, 2026, relayed from Alexis's email
 * "KPG Holiday Campaign - Edits"): "0% financing on every model", with no
 * Synchrony or 24-month fine print added or kept, and neither mentioned.
 *
 * This replaces the page's own 36-month terms (Nov 19: 0% for 36 months, then
 * 22.99% for 24, Synchrony Pay Later, acoustic or Shigeru only, the worked
 * example). Those terms, and the national 24-month terms, are no longer
 * printed on this route. That is a deliberate departure from the holiday
 * legal and the v6 verbatim terms, on Chance's call.
 *
 * Dec 2, 2026 (kawai-store-clearance-banner, client request via Chance): the
 * line is now "0% financing on every product" (the client wrote "every
 * products"; the user had the "s" dropped, Dec 2, 2026). It
 * also feeds the hero announcement band (_content.ts STORE_ANNOUNCEMENT) and
 * the holiday banner on the /store/<slug> page.
 *
 * Only this route reads this file. The national /fall-financing page keeps
 * campaign.ts / FALL_2026 (24 + 36) exactly as it is.
 */
export const holidayFinancing = {
  // kawai-store-clearance-banner (client request via Chance, Dec 2, 2026):
  // "0% financing on every product". The client wrote "every products"; the
  // user had the "s" dropped (Dec 2, 2026). Was "0% financing on every model".
  heading: '0% financing on every product',
  // The figure-free line above the button pair. kawai-store-contact-banner v1
  // (Chance, relayed by Marcy, 8:38 AM PT Nov 24, 2026): "Contact the store",
  // then that store's own name, address and phone, all read from the
  // storefront record (see SalePromo.storeContact). It replaces the reps'
  // shared St. Louis line (kawai-holiday-sale-rep-edits v1), which named one
  // showroom on all four store pages. No store name is typed here.
  // The national dealer note (campaign.ts financing.dealerNote = CTA_LEAD_IN)
  // stays unedited.
  contactLead: 'Contact the store',
} as const
