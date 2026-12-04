import { normalizeRegion, parseNominatimReverse, type ReverseRegion } from '@/lib/dealers/validation'

/**
 * Multi-provider geocoding utility for Payload CMS collection hooks.
 * Used by Dealers and Storefronts beforeValidate hooks.
 *
 * Provider chain (each tried in order until one succeeds):
 *   1. Nominatim structured search (OSM) — free, no key, 1 req/sec limit
 *   2. Nominatim free-text fallback     — handles abbreviations & unusual formats
 *   3. US Census Bureau geocoder        — US only, free, no key, no rate limit,
 *                                         authoritative coverage for commercial addresses
 *   4. Photon (komoot)                  — free, no key, OSM-based but different index,
 *                                         excellent Canadian & international coverage
 *
 * Nominatim usage policy: https://operations.osmfoundation.org/policies/nominatim/
 * Census Bureau API docs: https://geocoding.geo.census.gov/geocoder/Geocoding_Services_API.pdf
 * Photon docs: https://github.com/komoot/photon
 */

type NominatimResult = {
  lat: string
  lon: string
  display_name: string
}

type CensusBureauResult = {
  result: {
    addressMatches: Array<{
      coordinates: { x: number; y: number }
    }>
  }
}

type PhotonResult = {
  type: 'FeatureCollection'
  features: Array<{
    geometry: { type: 'Point'; coordinates: [number, number] } // [lng, lat]
    properties?: { countrycode?: string; state?: string }
  }>
}

interface AddressInput {
  street?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
}

type Coords = { latitude: number; longitude: number }

/** Result of a lookup that may fail for network reasons (as opposed to "no match"). */
export type LookupResult<T> = { ok: true; value: T | null } | { ok: false }

/** Maps common country names/codes to ISO 3166-1 alpha-2 for Nominatim structured search. */
function toCountryCode(country: string | undefined): string {
  if (!country) return 'US'
  const normalized = country.trim().toLowerCase()
  if (normalized === 'canada' || normalized === 'ca') return 'CA'
  if (normalized === 'usa' || normalized === 'united states' || normalized === 'us') return 'US'
  return normalized.toUpperCase()
}

function isUSAddress(country: string | undefined): boolean {
  return toCountryCode(country) === 'US'
}

/**
 * Strips suite/unit/apt suffixes and leading unit prefixes from a street address
 * so Nominatim structured search can match on the base street name.
 * e.g. "5024 Campbell Blvd., Suite K"   → "5024 Campbell Blvd."
 * e.g. "#1-4 12351 Bridgeport Road"     → "12351 Bridgeport Road"
 * e.g. "#6-8989 MacLeod Trail, SW"      → "8989 MacLeod Trail, SW"
 */
function stripSuiteFromStreet(street: string): string {
  return street
    .replace(/^#[\w-]+\s+/i, '')
    .replace(/,?\s*(suite|ste\.?|unit|apt\.?|building|bldg\.?|floor|fl\.?)\s*[a-z0-9-]*/gi, '')
    .trim()
}

/**
 * Nominatim allows 1 request/second. A save can now make several calls
 * (search passes + reverse + postal centroid), so space them out per process.
 */
let lastNominatimCall = 0
async function nominatimThrottle(): Promise<void> {
  const wait = lastNominatimCall + 1100 - Date.now()
  if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait))
  lastNominatimCall = Date.now()
}

async function fetchNominatim(params: URLSearchParams, userAgent: string): Promise<Coords | null> {
  try {
    await nominatimThrottle()
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
    })
    const results = (await res.json()) as NominatimResult[]
    if (results.length > 0 && results[0]) {
      const lat = parseFloat(results[0].lat)
      const lng = parseFloat(results[0].lon)
      if (!isNaN(lat) && !isNaN(lng)) return { latitude: lat, longitude: lng }
    }
  } catch {
    // fall through
  }
  return null
}

/**
 * US Census Bureau geocoder — authoritative US address coverage, free, no API key.
 * Falls back silently on non-US addresses or network errors.
 */
async function fetchCensusBureau(address: AddressInput): Promise<Coords | null> {
  if (!isUSAddress(address.country)) return null
  if (!address.street || !address.city || !address.state) return null

  try {
    const params = new URLSearchParams({
      street: stripSuiteFromStreet(address.street),
      city: address.city,
      state: address.state,
      benchmark: 'Public_AR_Current',
      format: 'json',
    })
    if (address.zipCode) params.set('zip', address.zipCode)

    const res = await fetch(
      `https://geocoding.geo.census.gov/geocoder/locations/address?${params.toString()}`,
      { headers: { Accept: 'application/json' } },
    )
    const data = (await res.json()) as CensusBureauResult
    const match = data.result?.addressMatches?.[0]
    if (match) {
      const lat = match.coordinates.y
      const lng = match.coordinates.x
      if (!isNaN(lat) && !isNaN(lng)) return { latitude: lat, longitude: lng }
    }
  } catch {
    // fall through
  }
  return null
}

/**
 * Photon (komoot.io) — OSM-based, free, no API key.
 * Different index than Nominatim so it often resolves addresses that Nominatim misses,
 * particularly Canadian addresses and unusual US street formats.
 */
async function fetchPhoton(address: AddressInput): Promise<Coords | null> {
  const parts = [
    address.street ? stripSuiteFromStreet(address.street) : undefined,
    address.city,
    address.state,
    address.zipCode,
    address.country,
  ].filter(Boolean)

  if (parts.length === 0) return null

  // Photon has no country filter, so ask for several hits and keep the first one
  // inside the record's country (and state/province, where Photon reports it).
  // Never return a hit outside the record's country — that's how "Ontario, CA"
  // once resolved to Ontario, Canada.
  const country = toCountryCode(address.country)
  const expectedState = normalizeRegion(address.state)?.code ?? null

  try {
    const params = new URLSearchParams({ q: parts.join(', '), limit: '5' })
    const res = await fetch(`https://photon.komoot.io/api/?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    })
    const data = (await res.json()) as PhotonResult
    const feature = data.features?.find(f => {
      const cc = f.properties?.countrycode?.toUpperCase()
      if (cc !== country) return false
      if (!expectedState || !f.properties?.state) return true
      const state = normalizeRegion(f.properties.state)?.code
      return !state || state === expectedState
    })
    if (feature) {
      const [lng, lat] = feature.geometry.coordinates
      if (lat !== undefined && lng !== undefined && !isNaN(lat) && !isNaN(lng)) {
        return { latitude: lat, longitude: lng }
      }
    }
  } catch {
    // fall through
  }
  return null
}

export async function nominatimGeocode(
  address: AddressInput,
  userAgent: string,
): Promise<Coords | null> {
  // Minimum viable geocoding: need at least a state
  if (!address.state) return null

  const country = toCountryCode(address.country)
  const cleanStreet = address.street ? stripSuiteFromStreet(address.street) : undefined

  // Pass 1: Nominatim structured search — omit street/city if not present
  const structuredParams = new URLSearchParams({
    state: address.state,
    country,
    countrycodes: country.toLowerCase(),
    format: 'json',
    limit: '1',
  })
  if (cleanStreet) structuredParams.set('street', cleanStreet)
  if (address.city) structuredParams.set('city', address.city)
  if (address.zipCode) structuredParams.set('postalcode', address.zipCode)

  const structured = await fetchNominatim(structuredParams, userAgent)
  if (structured) return structured

  // Pass 2: Nominatim free-text — handles abbreviations and unusual street formats
  const freeText = [cleanStreet, address.city, address.state, address.zipCode]
    .filter(Boolean)
    .join(', ')
  // countrycodes keeps the free-text pass inside the record's country
  const freeParams = new URLSearchParams({
    q: freeText,
    countrycodes: country.toLowerCase(),
    format: 'json',
    limit: '1',
  })
  const freeResult = await fetchNominatim(freeParams, userAgent)
  if (freeResult) return freeResult

  // Pass 3: US Census Bureau — authoritative US coverage, requires full address
  const census = await fetchCensusBureau(address)
  if (census) return census

  // Pass 4: Photon (komoot) — different OSM index, strong Canadian & international coverage
  return fetchPhoton(address)
}

/**
 * Reverse-geocode a pin to its country + state/province (Nominatim /reverse).
 * `ok: false` means the lookup itself failed (network/HTTP) — callers must not
 * block a save on that.
 */
export async function reverseGeocodeRegion(
  coords: Coords,
  userAgent: string,
): Promise<LookupResult<ReverseRegion>> {
  try {
    await nominatimThrottle()
    const params = new URLSearchParams({
      lat: String(coords.latitude),
      lon: String(coords.longitude),
      format: 'json',
      zoom: '10',
      addressdetails: '1',
    })
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
    })
    if (!res.ok) return { ok: false }
    const data = (await res.json()) as { address?: Record<string, string | undefined> }
    return { ok: true, value: parseNominatimReverse(data.address) }
  } catch {
    return { ok: false }
  }
}

/**
 * Centroid of a ZIP / postal code inside one country (Nominatim structured
 * postalcode search). US ZIP+4 is trimmed to the 5-digit ZIP.
 */
export async function postalCodeCentroid(
  zipCode: string,
  country: string | undefined,
  userAgent: string,
): Promise<LookupResult<Coords>> {
  const cc = toCountryCode(country)
  const postal = cc === 'US' ? zipCode.slice(0, 5) : zipCode
  try {
    await nominatimThrottle()
    const params = new URLSearchParams({
      postalcode: postal,
      countrycodes: cc.toLowerCase(),
      format: 'json',
      limit: '1',
    })
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
    })
    if (!res.ok) return { ok: false }
    const results = (await res.json()) as NominatimResult[]
    const first = results[0]
    if (!first) return { ok: true, value: null }
    const lat = parseFloat(first.lat)
    const lng = parseFloat(first.lon)
    if (isNaN(lat) || isNaN(lng)) return { ok: true, value: null }
    return { ok: true, value: { latitude: lat, longitude: lng } }
  } catch {
    return { ok: false }
  }
}
