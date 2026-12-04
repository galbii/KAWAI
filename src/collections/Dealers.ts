import type { CollectionConfig, CollectionAfterChangeHook, FieldAccess } from 'payload'
import { imageField } from '@/lib/payload/fields/media'
import { slugBeforeDuplicate } from '@/lib/payload/fields/slug'
import { revalidatePath, revalidateTag } from 'next/cache'
import { dealerGuardrails } from '@/lib/dealers/guardrails-hook'

/**
 * Field-level read guard for internal-only data.
 *
 * The Dealers collection has public read access (`read: () => true`) so the
 * dealer finder can query it unauthenticated. Placing a field on the "Internal"
 * tab hides it in the admin UI only — it is still returned by `/api/dealers`.
 * Any field carrying non-public business data must use this guard.
 */
const internalFieldAccess: FieldAccess = ({ req: { user } }) => Boolean(user)

const revalidateDealer: CollectionAfterChangeHook = async ({ doc, context }) => {
  // Prevent infinite loops
  if (context.skipRevalidation) return doc

  // Only revalidate active dealers
  if (!doc.isActive) return doc

  try {
    // Revalidate dealer detail page
    revalidatePath(`/find-a-dealer/${doc.slug}`)

    // Revalidate cache tags
    revalidateTag(`dealer-${doc.slug}`)

    // Revalidate main finder page
    revalidatePath('/find-a-dealer')

    // Revalidate Shigeru microsite dealers page if this is a Shigeru dealer
    if (doc.shigeruKawaiDealer) {
      revalidateTag('shigeru-dealers')
      revalidatePath('/shigeru/dealers')
    }

    console.log(`✅ Revalidated dealer page: /find-a-dealer/${doc.slug}`)
  } catch (error) {
    console.error(`❌ Revalidation failed for dealer ${doc.slug}:`, error)
  }

  return doc
}

export const Dealers: CollectionConfig = {
  slug: 'dealers',
  labels: {
    singular: 'Dealer',
    plural: 'Dealers',
  },
  admin: {
    group: 'Business',
    useAsTitle: 'dealerName',
    description: 'Manage authorized Kawai piano dealers with location, contact information, and service details for the dealer finder map.',
    defaultColumns: ['dealerName', 'listingType', 'dealerType', 'isActive', 'updatedAt'],
    components: {
      beforeList: [
        '/components/admin/FindADealerButton#SeedDealersButton',
        '/components/admin/FindADealerButton#FindADealerListButton',
      ],
      edit: {
        beforeDocumentControls: ['/components/admin/FindADealerButton#FindADealerDocButton'],
      },
    },
  },
  access: {
    read: () => true, // Public read access for dealer finder
  },
  hooks: {
    // Normalize + geocode + save-time guardrails (see src/lib/dealers/validation.ts)
    beforeValidate: [dealerGuardrails],
    afterChange: [revalidateDealer],
  },
  fields: [
    // Basic Information
    {
      name: 'dealerName',
      type: 'text',
      required: true,
      admin: {
        description: 'Full business name of the dealer (e.g., "Kawai Piano Gallery St. Louis", "John\'s Piano Center"). Multiple locations can share the same dealer name.'
      }
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      hooks: { beforeDuplicate: [slugBeforeDuplicate] },
      admin: {
        description: 'URL-friendly identifier (auto-generated from dealer name, e.g., "kawai-piano-gallery-st-louis")'
      },
      validate: (val: string | string[] | null | undefined) => {
        if (!val || typeof val !== 'string') return 'Slug is required'
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(val)) {
          return 'Slug must be URL-friendly (lowercase letters, numbers, and hyphens only)'
        }
        return true
      }
    },
    {
      name: 'isActive',
      type: 'checkbox',
      defaultValue: true,
      admin: {
        description: 'Controls whether this dealer appears in the dealer finder',
        position: 'sidebar'
      }
    },
    {
      name: 'listingType',
      type: 'select',
      defaultValue: 'showroom',
      index: true,
      options: [
        { label: 'Showroom (physical store)', value: 'showroom' },
        { label: 'Online retailer', value: 'online' },
      ],
      admin: {
        position: 'sidebar',
        description:
          'Online retailers need only a website URL. They show a "Shop Online" link instead of a city and phone, stay off the map, and are left out of Near Me results. Showrooms need street, city, state, ZIP, phone and a map pin.',
      },
    },
    {
      name: 'dataWarnings',
      type: 'textarea',
      label: 'Data warnings',
      access: { read: internalFieldAccess },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description:
          'Filled automatically on save: possible duplicates, older data problems, and pin checks that could not run. Fix what you can — these do not block saving.',
        condition: (data) => Boolean(data?.['dataWarnings']),
      },
    },
    {
      name: 'isFeatured',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description: 'Feature this dealer prominently in search results',
        position: 'sidebar'
      }
    },
    {
      name: 'dealerIdentification',
      type: 'text',
      admin: {
        description: 'Optional internal dealer ID or official records reference (e.g., "V111C00923")',
        position: 'sidebar',
        placeholder: 'V111C00923'
      }
    },
    {
      name: 'dbaName',
      type: 'text',
      admin: {
        description: 'DBA / alternate business name (e.g., "dba Piano Gallery")',
        placeholder: 'dba Piano Gallery'
      }
    },

    // Tabbed Content
    {
      type: 'tabs',
      tabs: [
        // Contact Information Tab
        {
          label: 'Contact Information',
          description: 'Primary contact details and address information',
          fields: [
            {
              name: 'contactInfo',
              type: 'group',
              fields: [
                {
                  name: 'phone',
                  type: 'text',
                  required: false,
                  admin: {
                    description: '10-digit phone, saved as 555-555-5555 (an "ext. 12" suffix is kept). Required for showrooms.',
                    placeholder: '(555) 123-4567'
                  }
                },
                {
                  name: 'email',
                  type: 'email',
                  admin: {
                    description: 'Primary contact email address'
                  }
                },
                {
                  name: 'website',
                  type: 'text',
                  admin: {
                    description: 'Dealer website URL (include https://). Required for online retailers — use the Kawai product page shoppers should land on.',
                    placeholder: 'https://example.com'
                  },
                  validate: (val: string | null | undefined) => {
                    if (!val) return true // Optional field
                    if (typeof val !== 'string') return 'Website must be a valid URL'
                    if (!val.match(/^https?:\/\/.+/)) {
                      return 'Website must be a valid URL starting with http:// or https://'
                    }
                    return true
                  }
                },
                {
                  name: 'fax',
                  type: 'text',
                  admin: {
                    description: 'Fax number (if applicable)',
                    placeholder: '(555) 123-4568'
                  }
                },
                {
                  name: 'contactPerson',
                  type: 'text',
                  admin: {
                    description: 'Primary contact name at this location',
                    placeholder: 'Jane Smith'
                  }
                }
              ]
            },

            {
              name: 'address',
              type: 'group',
              label: 'Physical Address',
              fields: [
                {
                  name: 'street',
                  type: 'text',
                  admin: {
                    description: 'Street address (e.g., "21 Meadows Circle Drive, Suite 312")',
                    placeholder: '123 Main Street'
                  }
                },
                {
                  name: 'city',
                  type: 'text',
                  admin: {
                    description: 'City name',
                    placeholder: 'St. Louis'
                  }
                },
                {
                  name: 'state',
                  type: 'text',
                  admin: {
                    description: '2-letter state or province code (MO, CA, BC, ON). Full names are converted automatically, and the country is set from it.',
                    placeholder: 'MO'
                  }
                },
                {
                  name: 'zipCode',
                  type: 'text',
                  admin: {
                    description: 'US: 5-digit ZIP or ZIP+4 (keep leading zeros). Canada: A1A 1A1.',
                    placeholder: '63367'
                  }
                },
                {
                  name: 'country',
                  type: 'text',
                  defaultValue: 'USA',
                  admin: {
                    description: 'Set automatically from the state/province code (USA or Canada).'
                  }
                }
              ],
              admin: {
                description: 'Complete physical address for map placement and directions'
              }
            },

            {
              name: 'coordinates',
              type: 'group',
              label: 'Geographic Coordinates',
              fields: [
                {
                  name: 'latitude',
                  type: 'number',
                  admin: {
                    step: 0.000001,
                    description: 'Auto-filled from the address above. Override only if the geocoded pin is inaccurate.'
                  }
                },
                {
                  name: 'longitude',
                  type: 'number',
                  admin: {
                    step: 0.000001,
                    description: 'Auto-filled from the address above. Override only if the geocoded pin is inaccurate.'
                  }
                },
                {
                  name: 'pinVerified',
                  type: 'checkbox',
                  label: 'Pin checked by hand',
                  defaultValue: false,
                  admin: {
                    description:
                      'Tick only after confirming the pin on a map. It lets the pin save even if it is outside the state or more than 25 miles from the ZIP (e.g. a new ZIP the geocoder does not know). Cleared automatically when the address is re-geocoded.'
                  }
                }
              ],
              admin: {
                description: '📍 Coordinates are automatically geocoded from the address whenever street, city, state, or ZIP changes. Manually enter only to fine-tune an inaccurate pin.',
                components: {
                  afterInput: ['/components/admin/GeocodeButton#GeocodeButton'],
                },
              }
            }
          ]
        },

        // Business Details Tab
        {
          label: 'Business Details',
          description: 'Operating hours, services, and additional information',
          fields: [
            {
              name: 'dealerType',
              type: 'select',
              required: true,
              defaultValue: 'dealer',
              options: [
                { label: 'Dealer', value: 'dealer' },
                { label: 'Branch', value: 'branch' },
                { label: 'Technician', value: 'technician' },
              ],
              admin: {
                description: 'Dealer, branch location, or piano technician — controls display in finder'
              }
            },
            {
              name: 'ecommerceDealer',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Online / e-commerce account rather than an RSM-managed brick-and-mortar dealer (e.g. Sam Ash, Sweetwater, Musician\'s Friend)',
              }
            },
            {
              name: 'shigeruKawaiDealer',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description: 'Authorized to sell Shigeru Kawai SK Series grands'
              }
            },
            {
              name: 'acousticPianoDealer',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description: 'Carries acoustic grand and upright pianos (GX BLAK, GL, K Series, etc.)'
              }
            },
            {
              name: 'professionalProductDealer',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description: 'Carries professional products (MP stage pianos, ES portables, VPC1, etc.)'
              }
            },
            {
              name: 'digitalPianoDealer',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description: 'Carries digital pianos (CA, CN, KDP Series, etc.)'
              }
            },

            {
              name: 'description',
              type: 'textarea',
              admin: {
                description: 'Brief description of the dealer (displayed in dealer finder results)'
              }
            },

            {
              name: 'hours',
              type: 'array',
              labels: {
                singular: 'Day',
                plural: 'Business Hours',
              },
              fields: [
                {
                  name: 'day',
                  type: 'select',
                  required: true,
                  options: [
                    { label: 'Monday', value: 'monday' },
                    { label: 'Tuesday', value: 'tuesday' },
                    { label: 'Wednesday', value: 'wednesday' },
                    { label: 'Thursday', value: 'thursday' },
                    { label: 'Friday', value: 'friday' },
                    { label: 'Saturday', value: 'saturday' },
                    { label: 'Sunday', value: 'sunday' }
                  ],
                  admin: {
                    description: 'Day of the week'
                  }
                },
                {
                  name: 'openTime',
                  type: 'text',
                  admin: {
                    description: 'Opening time (e.g., "10:00 AM")',
                    placeholder: '10:00 AM'
                  }
                },
                {
                  name: 'closeTime',
                  type: 'text',
                  admin: {
                    description: 'Closing time (e.g., "7:00 PM")',
                    placeholder: '7:00 PM'
                  }
                },
                {
                  name: 'isClosed',
                  type: 'checkbox',
                  defaultValue: false,
                  admin: {
                    description: 'Check if closed on this day'
                  }
                }
              ],
              defaultValue: [
                { day: 'monday', openTime: '10:00 AM', closeTime: '6:00 PM', isClosed: false },
                { day: 'tuesday', openTime: '10:00 AM', closeTime: '6:00 PM', isClosed: false },
                { day: 'wednesday', openTime: '10:00 AM', closeTime: '6:00 PM', isClosed: false },
                { day: 'thursday', openTime: '10:00 AM', closeTime: '6:00 PM', isClosed: false },
                { day: 'friday', openTime: '10:00 AM', closeTime: '6:00 PM', isClosed: false },
                { day: 'saturday', openTime: '10:00 AM', closeTime: '5:00 PM', isClosed: false },
                { day: 'sunday', openTime: '', closeTime: '', isClosed: true }
              ],
              admin: {
                description: 'Business hours for each day of the week'
              }
            },

            imageField('dealerImage', {
              admin: {
                description: 'Showroom or business photo (optional, for enhanced listings)'
              }
            }),

            {
              name: 'yearEstablished',
              type: 'number',
              admin: {
                description: 'Year the business was established (e.g., 1985)',
                placeholder: '1985'
              }
            }
          ]
        },

        // Service Area Tab
        {
          label: 'Service Area',
          description: 'Geographic coverage and service radius',
          fields: [
            {
              name: 'serviceArea',
              type: 'group',
              fields: [
                {
                  name: 'serviceRadius',
                  type: 'number',
                  admin: {
                    description: 'Service radius in miles (e.g., 50 for 50-mile radius)',
                    placeholder: '50'
                  }
                },
                {
                  name: 'primaryMarkets',
                  type: 'array',
                  label: 'Primary Markets',
                  fields: [
                    {
                      name: 'market',
                      type: 'text',
                      admin: {
                        description: 'City or region name',
                        placeholder: 'St. Louis Metro'
                      }
                    }
                  ],
                  admin: {
                    description: 'Primary cities/regions served (for search filtering)'
                  }
                },
                {
                  name: 'statesServed',
                  type: 'array',
                  label: 'States Served',
                  fields: [
                    {
                      name: 'state',
                      type: 'text',
                      admin: {
                        description: 'State abbreviation (e.g., MO, IL)',
                        placeholder: 'MO'
                      }
                    }
                  ],
                  admin: {
                    description: 'States where dealer provides services or delivery'
                  }
                }
              ]
            }
          ]
        },

        // Internal Tab
        {
          label: 'Internal',
          description: 'Internal Kawai admin data — not displayed publicly',
          fields: [
            {
              name: 'rsmEmail',
              type: 'email',
              label: 'RSM Contact Email',
              access: { read: internalFieldAccess },
              admin: {
                description:
                  'Regional Sales Manager contact email. Internal only — read access is restricted to authenticated users and this field is never returned by the public dealer API.',
                placeholder: 'kmccoy@kawaius.com'
              }
            },
            {
              name: 'region',
              type: 'text',
              admin: {
                description: 'Sales territory / rep name (e.g., "Kerry McCoy", "Western Canada")',
                placeholder: 'Kerry McCoy'
              }
            },
            {
              name: 'paymentTerms',
              type: 'text',
              admin: {
                description: 'Payment terms from KAC/KCM records (e.g., "PAS/Net 30 Days")',
                placeholder: 'PAS/Net 30 Days'
              }
            },
            {
              name: 'leadCount',
              type: 'number',
              label: 'Website Leads Received',
              defaultValue: 0,
              min: 0,
              // Indexed so the dealer list can be sorted by lead volume.
              index: true,
              admin: {
                readOnly: true,
                description:
                  'How many website leads have chosen this dealer in the post-signup picker. Incremented automatically by lead routing — edit the database directly if it ever needs correcting.'
              }
            }
          ]
        },

        // SEO & Metadata Tab
        {
          label: 'SEO & Metadata',
          description: 'Search engine optimization settings',
          fields: [
            {
              name: 'seo',
              type: 'group',
              admin: {
                description:
                  'Switch the locale (top of page) to override these fields for ca.kawaius.com. Blank CA values fall back to the US value.'
              },
              fields: [
                {
                  name: 'metaTitle',
                  type: 'text',
                  localized: true,
                  admin: {
                    description: 'Custom meta title (leave empty to auto-generate from dealer name)'
                  }
                },
                {
                  name: 'metaDescription',
                  type: 'textarea',
                  maxLength: 160,
                  localized: true,
                  admin: {
                    description: 'Meta description for search engines (max 160 characters)'
                  }
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
