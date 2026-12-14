'use client'

import Script from 'next/script'

// Kawai's HubSpot "Technician Application Request" form, embedded exactly as
// HubSpot gave it. Submissions go to Kawai Technical Services; the form's
// fields, consent wording and Privacy Policy link live in HubSpot, not here.
export function TechnicianApplicationForm() {
  return (
    <div className="min-h-[320px]">
      <Script src="https://js.hsforms.net/forms/embed/21987263.js" strategy="afterInteractive" />
      <div
        className="hs-form-frame"
        data-region="na1"
        data-form-id="6d196b83-c466-4cc7-b394-94f5846d9441"
        data-portal-id="21987263"
      />
    </div>
  )
}
