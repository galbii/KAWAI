/**
 * Dealer save-time guardrails — pure logic (no Payload, no network).
 *
 * Used by the Dealers `beforeValidate` hook (src/lib/dealers/guardrails-hook.ts).
 * Order follows Kawai's "Find a Dealer: Data Fixes" PDF (Dec 2026):
 *   1. Pin sanity (pin inside the record's state/province, ≤ 25 mi from the ZIP centroid)
 *   2. Country from state/province code; full names → 2-letter codes
 *   3. Required fields by listing type (+ ≥ 1 product category)
 *   4. Formats: US ZIP / Canadian postal code / 10-digit phone
 *   5. Duplicate warnings (never block)
 *
 * Legacy-safe: every issue carries the field paths that "own" it. On update the
 * hook only blocks on issues whose owning fields changed in this save; anything
 * else is reported as a warning so old records never get stuck.
 */
import { calculateDistance } from '@/lib/utils/dealer-search'
import { US_STATES } from '@/lib/utils/us-states'
import { isOnlineListing } from './listing-type'

// ─── Region tables ───────────────────────────────────────────────────────────

export type DealerCountry = 'USA' | 'Canada'

export interface Region {
  /** 2-letter uppercase code, e.g. "OH", "BC" */
  code: string
  country: DealerCountry
}

/** US territories that dealers may list under, beyond the 50 states + DC. */
const US_TERRITORIES: Record<string, string> = {
  PR: 'Puerto Rico',
  GU: 'Guam',
  VI: 'U.S. Virgin Islands',
}

export const CA_PROVINCES: Record<string, string> = {
  AB: 'Alberta',
  BC: 'British Columbia',
  MB: 'Manitoba',
  NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador',
  NS: 'Nova Scotia',
  NT: 'Northwest Territories',
  NU: 'Nunavut',
  ON: 'Ontario',
  PE: 'Prince Edward Island',
  QC: 'Quebec',
  SK: 'Saskatchewan',
  YT: 'Yukon',
}

const US_CODES: Record<string, string> = { ...US_STATES, ...US_TERRITORIES }

const REGION_ALIASES: Record<string, string> = {
  'WASHINGTON DC': 'DC',
  'DISTRICT OF COLUMBIA': 'DC',
  'VIRGIN ISLANDS': 'VI',
  'US VIRGIN ISLANDS': 'VI',
  NEWFOUNDLAND: 'NL',
  LABRADOR: 'NL',
  NFLD: 'NL',
  PEI: 'PE',
  'YUKON TERRITORY': 'YT',
  'YUKON TERRITORIES': 'YT',
  'NORTHWEST TERRITORY': 'NT',
}

/** Uppercase, strip accents and periods, collapse whitespace. */
function regionKey(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function regionFromCode(code: string): Region | null {
  if (code in US_CODES) return { code, country: 'USA' }
  if (code in CA_PROVINCES) return { code, country: 'Canada' }
  return null
}

/**
 * Resolve "OH", "oh", "Ohio", "British Columbia", "Québec", "D.C." … to a
 * 2-letter code plus its country. Returns null for anything unrecognised.
 */
export function normalizeRegion(input: string | null | undefined): Region | null {
  if (!input) return null
  const key = regionKey(input)
  if (!key) return null

  if (key.length === 2) return regionFromCode(key)

  for (const [code, name] of Object.entries(US_CODES)) {
    if (regionKey(name) === key) return { code, country: 'USA' }
  }
  for (const [code, name] of Object.entries(CA_PROVINCES)) {
    if (regionKey(name) === key) return { code, country: 'Canada' }
  }
  const alias = REGION_ALIASES[key]
  return alias ? regionFromCode(alias) : null
}

/** Canonical country label ("USA" / "Canada") from free text, or null if neither. */
export function normalizeCountry(input: string | null | undefined): DealerCountry | null {
  if (!input) return null
  const key = regionKey(input)
  if (['USA', 'US', 'UNITED STATES', 'UNITED STATES OF AMERICA', 'PR', 'PUERTO RICO'].includes(key)) {
    return 'USA'
  }
  if (['CANADA', 'CA', 'CAN'].includes(key)) return 'Canada'
  return null
}

/** ISO 3166-1 alpha-2 (lowercase) for a dealer country label. */
export function countryIso(country: DealerCountry): 'us' | 'ca' {
  return country === 'Canada' ? 'ca' : 'us'
}

// ─── Format normalizers ──────────────────────────────────────────────────────

export interface Normalized {
  value: string
  valid: boolean
}

const PROVINCE_OR_STATE_PREFIX = /^([A-Z]{2})\s+/

/**
 * US: "44101", "44101-1234", "441011234" → 5 or ZIP+4 (text, leading zeros kept).
 * Canada: "v1a2g5", "V1A-2G5", "BC V1A 2G5" → "V1A 2G5".
 * Other countries: trimmed, always valid. Empty is valid (required-ness is separate).
 */
export function normalizePostalCode(
  raw: string | null | undefined,
  country: DealerCountry | null,
): Normalized {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return { value: '', valid: true }
  if (!country) return { value: trimmed, valid: true }

  let up = trimmed.toUpperCase().replace(/\s+/g, ' ')
  const prefix = up.match(PROVINCE_OR_STATE_PREFIX)
  if (prefix?.[1] && regionFromCode(prefix[1])) up = up.slice(prefix[0].length)

  if (country === 'Canada') {
    const m = up.match(/^([A-Z]\d[A-Z])[\s-]*(\d[A-Z]\d)$/)
    return m ? { value: `${m[1]} ${m[2]}`, valid: true } : { value: trimmed, valid: false }
  }

  const m = up.match(/^(\d{5})(?:[\s-]?(\d{4}))?$/)
  if (!m) return { value: trimmed, valid: false }
  return { value: m[2] ? `${m[1]}-${m[2]}` : `${m[1]}`, valid: true }
}

const EXTENSION = /\s*[,;]?\s*(?:ext\.?|extension|x)\s*(\d{1,6})\s*$/i

/**
 * 10-digit North American number (a leading 1 and any formatting allowed),
 * stored as "555-555-5555", keeping an extension as " ext. 12".
 */
export function normalizePhone(raw: string | null | undefined): Normalized {
  const trimmed = (raw ?? '').trim()
  if (!trimmed) return { value: '', valid: true }

  const extMatch = trimmed.match(EXTENSION)
  const ext = extMatch?.[1]
  const main = extMatch ? trimmed.slice(0, extMatch.index) : trimmed

  let digits = main.replace(/\D/g, '')
  if (digits.length === 11 && digits.startsWith('1')) digits = digits.slice(1)
  if (digits.length !== 10) return { value: trimmed, valid: false }

  const formatted = `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
  return { value: ext ? `${formatted} ext. ${ext}` : formatted, valid: true }
}

export function isValidWebsite(url: string | null | undefined): boolean {
  if (!url) return false
  return /^https?:\/\/[^\s/.]+\.[^\s]+$/i.test(url.trim())
}

/** Collapse whitespace, trim, and straighten curly apostrophes. */
export function cleanText(value: string | null | undefined): string {
  return (value ?? '').replace(/[‘’ʼ]/g, "'").replace(/\s+/g, ' ').trim()
}

// ─── Dealer shape (subset of the Payload type, all optional for partial data) ─

export interface DealerLike {
  id?: string | number | null
  dealerName?: string | null
  isActive?: boolean | null
  listingType?: string | null
  address?: {
    street?: string | null
    city?: string | null
    state?: string | null
    zipCode?: string | null
    country?: string | null
  } | null
  contactInfo?: {
    phone?: string | null
    email?: string | null
    website?: string | null
  } | null
  coordinates?: {
    latitude?: number | null
    longitude?: number | null
    pinVerified?: boolean | null
  } | null
  shigeruKawaiDealer?: boolean | null
  acousticPianoDealer?: boolean | null
  professionalProductDealer?: boolean | null
  digitalPianoDealer?: boolean | null
}

export const CATEGORY_PATHS = [
  'digitalPianoDealer',
  'acousticPianoDealer',
  'shigeruKawaiDealer',
  'professionalProductDealer',
] as const

const ADDRESS_PATHS = ['address.street', 'address.city', 'address.state', 'address.zipCode', 'address.country']
const PIN_PATHS = ['coordinates.latitude', 'coordinates.longitude', 'coordinates.pinVerified']

/**
 * The normalizations that apply on every save: country from state/province,
 * 2-letter codes, postal spacing, phone format, trimmed text. Returns a new
 * object; fields that can't be normalized are left as entered.
 */
export function normalizeDealer<T extends DealerLike>(doc: T): T {
  const out: T = { ...doc }

  if (typeof doc.dealerName === 'string') out.dealerName = cleanText(doc.dealerName)

  if (doc.address) {
    const address = { ...doc.address }
    for (const key of ['street', 'city', 'state', 'zipCode', 'country'] as const) {
      const v = address[key]
      if (typeof v === 'string') address[key] = cleanText(v)
    }

    const region = normalizeRegion(address.state)
    if (region) {
      address.state = region.code
      address.country = region.country
    } else {
      const country = normalizeCountry(address.country)
      if (country) address.country = country
    }

    const postal = normalizePostalCode(address.zipCode, normalizeCountry(address.country))
    if (postal.valid && typeof address.zipCode === 'string') address.zipCode = postal.value

    out.address = address
  }

  if (doc.contactInfo) {
    const contactInfo = { ...doc.contactInfo }
    const phone = normalizePhone(contactInfo.phone)
    if (phone.valid && typeof contactInfo.phone === 'string') contactInfo.phone = phone.value
    if (typeof contactInfo.website === 'string') contactInfo.website = contactInfo.website.trim()
    if (typeof contactInfo.email === 'string') contactInfo.email = contactInfo.email.trim()
    out.contactInfo = contactInfo
  }

  return out
}

// ─── Validation ──────────────────────────────────────────────────────────────

export interface DealerIssue {
  /** Field path the admin UI highlights, e.g. "address.zipCode" */
  path: string
  message: string
  /** If any of these paths changed in this save, the issue blocks; otherwise it's a warning. */
  triggers: string[]
}

/** Listing type and activation changes re-apply every rule. */
const withScope = (...paths: string[]) => [...paths, 'listingType', 'isActive']

export function hasPin(doc: DealerLike): boolean {
  const lat = doc.coordinates?.latitude
  const lng = doc.coordinates?.longitude
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    !(lat === 0 && lng === 0)
  )
}

/**
 * Required fields + formats (rules 2–4). Expects a doc that already went
 * through `normalizeDealer` and has partial update data merged onto the
 * original document.
 */
export function validateDealer(doc: DealerLike): DealerIssue[] {
  const issues: DealerIssue[] = []
  const online = isOnlineListing(doc)
  const address = doc.address ?? {}
  const contact = doc.contactInfo ?? {}
  const blank = (v: string | null | undefined) => !v || !v.trim()

  // Every listing: ≥ 1 product category
  if (!CATEGORY_PATHS.some(p => doc[p] === true)) {
    issues.push({
      path: 'digitalPianoDealer',
      message: 'Pick at least one product category (Digital, Acoustic, Shigeru Kawai or Professional).',
      triggers: withScope(...CATEGORY_PATHS),
    })
  }

  if (online) {
    if (blank(contact.website)) {
      issues.push({
        path: 'contactInfo.website',
        message: 'An online retailer needs a website URL (the Kawai product page shoppers should land on).',
        triggers: withScope('contactInfo.website'),
      })
    }
  } else {
    const required: Array<[string, string | null | undefined, string]> = [
      ['address.street', address.street, 'Street address is required for a showroom.'],
      ['address.city', address.city, 'City is required for a showroom.'],
      ['address.state', address.state, 'State or province is required for a showroom.'],
      ['address.zipCode', address.zipCode, 'ZIP or postal code is required for a showroom.'],
      ['contactInfo.phone', contact.phone, 'Phone number is required for a showroom.'],
    ]
    for (const [path, value, message] of required) {
      if (blank(value)) issues.push({ path, message, triggers: withScope(path) })
    }
    if (!hasPin(doc)) {
      issues.push({
        path: 'coordinates.latitude',
        message:
          'A showroom needs a map pin. The address could not be geocoded — check it, or enter the latitude/longitude by hand.',
        triggers: withScope(...PIN_PATHS, ...ADDRESS_PATHS),
      })
    }
  }

  // State code: must be a known 2-letter code for US/Canadian (or unlabelled) addresses
  const country = normalizeCountry(address.country)
  const countryKnownOrBlank = country !== null || blank(address.country)
  if (!blank(address.state) && countryKnownOrBlank && !normalizeRegion(address.state)) {
    issues.push({
      path: 'address.state',
      message: `"${address.state}" isn't a US state or Canadian province. Use the 2-letter code (e.g. OH, BC).`,
      triggers: withScope('address.state'),
    })
  }

  if (!blank(address.zipCode) && country) {
    const postal = normalizePostalCode(address.zipCode, country)
    if (!postal.valid) {
      issues.push({
        path: 'address.zipCode',
        message:
          country === 'Canada'
            ? `"${address.zipCode}" isn't a Canadian postal code. Use the A1A 1A1 format.`
            : `"${address.zipCode}" isn't a US ZIP code. Use 5 digits or ZIP+4 (12345-6789), keeping leading zeros.`,
        triggers: withScope('address.zipCode', 'address.state', 'address.country'),
      })
    }
  }

  if (!blank(contact.phone) && !normalizePhone(contact.phone).valid) {
    issues.push({
      path: 'contactInfo.phone',
      message: `"${contact.phone}" isn't a 10-digit phone number. Use 555-555-5555 (an "ext. 12" suffix is fine).`,
      triggers: withScope('contactInfo.phone'),
    })
  }

  if (!blank(contact.website) && !isValidWebsite(contact.website)) {
    issues.push({
      path: 'contactInfo.website',
      message: 'Website must be a full URL starting with https:// (or http://).',
      triggers: withScope('contactInfo.website'),
    })
  }

  return issues
}

// ─── Pin sanity (rule 1) ─────────────────────────────────────────────────────

export const MAX_PIN_DISTANCE_MILES = 25

export interface ReverseRegion {
  /** ISO alpha-2, lowercase ("us", "ca", …) */
  countryCode: string | null
  /** 2-letter state/province code when known */
  stateCode: string | null
}

type NominatimReverseAddress = Record<string, string | undefined>

/** Parse a Nominatim /reverse `address` object into country + state codes. */
export function parseNominatimReverse(address: NominatimReverseAddress | null | undefined): ReverseRegion | null {
  if (!address) return null
  const rawCountry = address['country_code']?.toLowerCase() ?? null
  if (!rawCountry) return null

  // OSM sometimes reports US territories as their own country codes
  if (['pr', 'gu', 'vi'].includes(rawCountry)) {
    return { countryCode: 'us', stateCode: rawCountry.toUpperCase() }
  }

  const iso = address['ISO3166-2-lvl4'] ?? address['ISO3166-2-lvl3'] ?? null
  let stateCode: string | null = null
  if (iso) {
    const part = iso.split('-')[1]
    if (part && part.length === 2) stateCode = part.toUpperCase()
  }
  if (!stateCode) stateCode = normalizeRegion(address['state'])?.code ?? null

  return { countryCode: rawCountry, stateCode }
}

export interface PinCheckInput {
  pin: { latitude: number; longitude: number }
  /** The record's own state/province */
  expected: Region
  zipCode: string | null | undefined
  /** Reverse-geocode of the pin; null if the lookup failed */
  reverse: ReverseRegion | null
  /** Centroid of the record's ZIP/postal code; null if the lookup failed */
  postalCentroid: { latitude: number; longitude: number } | null
}

export interface PinCheckResult {
  issues: DealerIssue[]
  /** Checks that couldn't run (network or no data) — reported as warnings */
  unverified: string[]
}

const PIN_TRIGGERS = [...PIN_PATHS, ...ADDRESS_PATHS]

export function checkPin(input: PinCheckInput): PinCheckResult {
  const { pin, expected, reverse, postalCentroid } = input
  const issues: DealerIssue[] = []
  const unverified: string[] = []
  const where = expected.country === 'Canada' ? 'province' : 'state'

  if (!reverse) {
    unverified.push(`Couldn't confirm the map pin is inside ${expected.code} (lookup unavailable). Check the pin on the map.`)
  } else if (reverse.countryCode && reverse.countryCode !== countryIso(expected.country)) {
    issues.push({
      path: 'coordinates.latitude',
      message: `The map pin is outside ${expected.country === 'Canada' ? 'Canada' : 'the USA'} (it landed in country "${reverse.countryCode.toUpperCase()}"), but the address is in ${expected.code}. Check the address or move the pin.`,
      triggers: PIN_TRIGGERS,
    })
  } else if (reverse.stateCode && reverse.stateCode !== expected.code) {
    issues.push({
      path: 'coordinates.latitude',
      message: `The map pin is in ${reverse.stateCode}, but the address ${where} is ${expected.code}. Check the address or move the pin.`,
      triggers: PIN_TRIGGERS,
    })
  }

  if (input.zipCode) {
    if (!postalCentroid) {
      unverified.push(`Couldn't locate ZIP/postal code ${input.zipCode} to check the pin distance. Check the pin on the map.`)
    } else {
      const miles = calculateDistance(
        pin.latitude,
        pin.longitude,
        postalCentroid.latitude,
        postalCentroid.longitude,
      )
      if (miles > MAX_PIN_DISTANCE_MILES) {
        issues.push({
          path: 'coordinates.latitude',
          message: `The map pin is ${Math.round(miles)} miles from ZIP/postal code ${input.zipCode} (limit ${MAX_PIN_DISTANCE_MILES}). Check the address or move the pin.`,
          triggers: PIN_TRIGGERS,
        })
      }
    }
  }

  return { issues, unverified }
}

// ─── Duplicates (rule 5, warn only) ──────────────────────────────────────────

const keyText = (v: string | null | undefined) =>
  cleanText(v)
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const keyPhone = (v: string | null | undefined) => {
  const n = normalizePhone(v)
  if (!n.valid || !n.value) return ''
  return n.value.replace(/\D/g, '').slice(0, 10)
}

export function findDuplicateWarnings(doc: DealerLike, others: DealerLike[]): string[] {
  const name = keyText(doc.dealerName)
  const city = keyText(doc.address?.city)
  const street = keyText(doc.address?.street)
  const phone = keyPhone(doc.contactInfo?.phone)
  const email = (doc.contactInfo?.email ?? '').trim().toLowerCase()

  const warnings: string[] = []
  for (const other of others) {
    if (doc.id != null && other.id != null && String(other.id) === String(doc.id)) continue
    const reasons: string[] = []
    if (name && city && keyText(other.dealerName) === name && keyText(other.address?.city) === city) {
      reasons.push('same name and city')
    }
    if (street && keyText(other.address?.street) === street) reasons.push('same street address')
    if (phone && keyPhone(other.contactInfo?.phone) === phone) reasons.push('same phone')
    if (email && (other.contactInfo?.email ?? '').trim().toLowerCase() === email) reasons.push('same email')
    if (reasons.length === 0) continue

    const where = [other.address?.city, other.address?.state].filter(Boolean).join(', ')
    warnings.push(
      `Possible duplicate of "${other.dealerName ?? 'Unnamed dealer'}"${where ? ` (${where})` : ''}: ${reasons.join(', ')}.`,
    )
  }
  return warnings
}

// ─── Change detection + block/warn split ─────────────────────────────────────

export const TRACKED_PATHS = [
  'dealerName',
  'isActive',
  'listingType',
  ...ADDRESS_PATHS,
  'contactInfo.phone',
  'contactInfo.email',
  'contactInfo.website',
  ...PIN_PATHS,
  ...CATEGORY_PATHS,
] as const

const BOOLEAN_PATHS = new Set<string>([...CATEGORY_PATHS, 'coordinates.pinVerified'])

export function getPath(obj: unknown, path: string): unknown {
  let cur: unknown = obj
  for (const part of path.split('.')) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = (cur as Record<string, unknown>)[part]
  }
  return cur
}

/** Comparable form so legacy "missing" values equal their defaults. */
function comparable(path: string, value: unknown): string {
  if (path === 'listingType') return typeof value === 'string' && value ? value : 'showroom'
  if (path === 'isActive') return String(value !== false)
  if (BOOLEAN_PATHS.has(path)) return String(value === true)
  if (value === null || value === undefined) return ''
  if (typeof value === 'number') return Number.isNaN(value) ? '' : String(value)
  if (typeof value === 'string') return value.trim()
  return JSON.stringify(value)
}

/**
 * Which tracked fields changed in this save. Create → 'all'. On update, a path
 * absent from `data` (partial Local API update) counts as unchanged.
 */
export function detectChangedPaths(
  data: unknown,
  originalDoc: unknown,
  operation: 'create' | 'update',
): Set<string> | 'all' {
  if (operation === 'create' || !originalDoc) return 'all'
  const changed = new Set<string>()
  for (const path of TRACKED_PATHS) {
    const incoming = getPath(data, path)
    if (incoming === undefined) continue
    if (comparable(path, incoming) !== comparable(path, getPath(originalDoc, path))) changed.add(path)
  }
  // Re-activating a listing re-applies every rule to it.
  if (changed.has('isActive') && getPath(data, 'isActive') === false) changed.delete('isActive')
  return changed
}

export function splitIssues(
  issues: DealerIssue[],
  changed: Set<string> | 'all',
  options: { exempt?: boolean } = {},
): { errors: DealerIssue[]; warnings: DealerIssue[] } {
  const errors: DealerIssue[] = []
  const warnings: DealerIssue[] = []
  for (const issue of issues) {
    const blocks =
      !options.exempt && (changed === 'all' || issue.triggers.some(t => changed.has(t)))
    ;(blocks ? errors : warnings).push(issue)
  }
  return { errors, warnings }
}
