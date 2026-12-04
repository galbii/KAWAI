import { ValidationError, type CollectionBeforeValidateHook } from 'payload'
import {
  nominatimGeocode,
  postalCodeCentroid,
  reverseGeocodeRegion,
} from '@/lib/payload/geocode'
import { isOnlineListing } from './listing-type'
import {
  checkPin,
  detectChangedPaths,
  findDuplicateWarnings,
  hasPin,
  normalizeDealer,
  normalizePostalCode,
  normalizeRegion,
  splitIssues,
  validateDealer,
  type DealerIssue,
  type DealerLike,
} from './validation'

const USER_AGENT = 'KawaiPianoRetailPlatform/1.0 (admin dealer geocoding)'

const ADDRESS_GEOCODE_PATHS = ['address.street', 'address.city', 'address.state', 'address.zipCode']
const COORD_PATHS = ['coordinates.latitude', 'coordinates.longitude']

type Group = Record<string, unknown>

function asGroup(value: unknown): Group {
  return value && typeof value === 'object' ? (value as Group) : {}
}

/**
 * Dealers `beforeValidate`: normalize → geocode → guardrails.
 *
 * 1. Normalizes on every save (country from state/province, 2-letter codes,
 *    postal spacing, phone 555-555-5555, trimmed text).
 * 2. Geocodes showrooms (create without a pin, or address changed without the
 *    admin also moving the pin). The geocoder is restricted to the record's country.
 * 3. Validates required fields, formats and pin sanity. Problems in fields that
 *    changed in this save (or on create / re-activation / listing-type change)
 *    block the save; problems in untouched legacy fields become warnings.
 *    Inactive listings never block.
 * 4. Warns (never blocks) on likely duplicates.
 *
 * Warnings are written to the read-only `dataWarnings` sidebar field.
 * Set `context.skipGuardrails` for system writes (e.g. lead counters).
 */
export const dealerGuardrails: CollectionBeforeValidateHook = async ({
  data,
  originalDoc,
  operation,
  req,
  context,
}) => {
  if (!data) return data
  if (context?.skipGuardrails) return data

  const op = operation === 'create' ? 'create' : 'update'
  // Change detection runs on the raw incoming data, before normalization, so
  // normalizing a legacy value never counts as the admin "changing" it.
  const changed = detectChangedPaths(data, originalDoc, op)
  const isChanged = (path: string) => changed === 'all' || changed.has(path)

  const original = asGroup(originalDoc)
  const merged = {
    ...original,
    ...data,
    address: { ...asGroup(original['address']), ...asGroup(data['address']) },
    contactInfo: { ...asGroup(original['contactInfo']), ...asGroup(data['contactInfo']) },
    coordinates: { ...asGroup(original['coordinates']), ...asGroup(data['coordinates']) },
  } as DealerLike & Group

  const normalized = normalizeDealer(merged)

  // Write normalizations back so they persist.
  if (typeof normalized.dealerName === 'string' && normalized.dealerName !== merged.dealerName) {
    data['dealerName'] = normalized.dealerName
  }
  data['address'] = { ...asGroup(data['address']), ...asGroup(normalized.address) }
  data['contactInfo'] = { ...asGroup(data['contactInfo']), ...asGroup(normalized.contactInfo) }

  const online = isOnlineListing(normalized)
  const exempt = normalized.isActive === false
  const address = normalized.address ?? {}

  // ── Geocode (showrooms only — online listings never go on the map) ──────────
  let geocodedNow = false
  if (!online && address.state) {
    const addressChanged = ADDRESS_GEOCODE_PATHS.some(isChanged)
    const coordsChangedByAdmin = op === 'update' && COORD_PATHS.some(isChanged)
    const shouldGeocode =
      (op === 'create' && !hasPin(normalized)) ||
      (op === 'update' && addressChanged && !coordsChangedByAdmin)

    if (shouldGeocode) {
      // The old pin no longer matches the address, so a "checked by hand" flag
      // on it no longer applies either.
      if (normalized.coordinates?.pinVerified) {
        data['coordinates'] = { ...asGroup(data['coordinates']), pinVerified: false }
        normalized.coordinates = { ...normalized.coordinates, pinVerified: false }
      }
      const displayAddress = [address.street, address.city, address.state, address.zipCode]
        .filter(Boolean)
        .join(', ')
      const coords = await nominatimGeocode(
        {
          state: address.state,
          ...(address.street ? { street: address.street } : {}),
          ...(address.city ? { city: address.city } : {}),
          ...(address.zipCode ? { zipCode: address.zipCode } : {}),
          ...(address.country ? { country: address.country } : {}),
        },
        USER_AGENT,
      )

      if (coords) {
        const nextCoords = { ...asGroup(data['coordinates']), ...coords, pinVerified: false }
        data['coordinates'] = nextCoords
        normalized.coordinates = { ...normalized.coordinates, ...coords, pinVerified: false }
        geocodedNow = true
        req.payload.logger.info(`[Dealers] Geocoded "${displayAddress}" → ${coords.latitude}, ${coords.longitude}`)
      } else {
        req.payload.logger.warn(`[Dealers] No geocoding result for: ${displayAddress}`)
      }
    }
  }

  // ── Required fields + formats ──────────────────────────────────────────────
  const issues: DealerIssue[] = validateDealer(normalized)
  const notes: string[] = []

  // ── Pin sanity ─────────────────────────────────────────────────────────────
  const pinRelevantChange =
    geocodedNow ||
    [...COORD_PATHS, ...ADDRESS_GEOCODE_PATHS, 'address.country', 'listingType', 'isActive'].some(isChanged)

  if (!online && !exempt && pinRelevantChange && hasPin(normalized)) {
    const region = normalizeRegion(address.state)
    if (region) {
      const pin = {
        latitude: normalized.coordinates!.latitude as number,
        longitude: normalized.coordinates!.longitude as number,
      }
      const zip =
        address.zipCode && normalizePostalCode(address.zipCode, region.country).valid
          ? address.zipCode
          : null

      const reverse = await reverseGeocodeRegion(pin, USER_AGENT)
      const centroid = zip
        ? await postalCodeCentroid(zip, region.country, USER_AGENT)
        : ({ ok: true, value: null } as const)

      if (!reverse.ok || !centroid.ok) {
        req.payload.logger.warn(
          `[Dealers] Pin check lookup failed for "${normalized.dealerName ?? ''}" — saving without it`,
        )
      }

      const result = checkPin({
        pin,
        expected: region,
        zipCode: zip,
        reverse: reverse.ok ? reverse.value : null,
        postalCentroid: centroid.ok ? centroid.value : null,
      })

      if (normalized.coordinates?.pinVerified) {
        notes.push(...result.issues.map(i => `${i.message} (Pin marked as checked by hand, so this didn't block the save.)`))
      } else {
        issues.push(...result.issues)
      }
      notes.push(...result.unverified)
    }
  }

  // ── Duplicates (warn only) ─────────────────────────────────────────────────
  if (!exempt) {
    try {
      const id = original['id']
      const others = await req.payload.find({
        collection: 'dealers',
        where: {
          and: [
            { isActive: { equals: true } },
            ...(id ? [{ id: { not_equals: id } }] : []),
          ],
        },
        select: { dealerName: true, address: true, contactInfo: true },
        depth: 0,
        limit: 0,
        pagination: false,
        req,
      })
      notes.push(
        ...findDuplicateWarnings(
          { ...normalized, id: typeof id === 'string' || typeof id === 'number' ? id : null },
          others.docs as DealerLike[],
        ),
      )
    } catch (err) {
      req.payload.logger.warn(`[Dealers] Duplicate check skipped: ${String(err)}`)
    }
  }

  const { errors, warnings } = splitIssues(issues, changed, { exempt })
  const lines = [...warnings.map(w => w.message), ...notes]
  data['dataWarnings'] = lines.length > 0 ? lines.map(l => `• ${l}`).join('\n') : ''

  if (errors.length > 0) {
    throw new ValidationError({
      collection: 'dealers',
      errors: errors.map(({ path, message }) => ({ path, message })),
      req,
    })
  }

  return data
}
