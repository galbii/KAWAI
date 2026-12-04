/**
 * Pure unit tests for dealer guardrails (no DB, no network).
 * Run with: bun test src/lib/dealers/validation.test.ts
 */
import { describe, test, expect } from 'bun:test'
import {
  checkPin,
  detectChangedPaths,
  findDuplicateWarnings,
  normalizeDealer,
  normalizePhone,
  normalizePostalCode,
  normalizeRegion,
  parseNominatimReverse,
  splitIssues,
  validateDealer,
  type DealerLike,
} from './validation'
import { isOnlineListing } from './listing-type'

const showroom: DealerLike = {
  id: 'a1',
  dealerName: 'Test Piano Co',
  isActive: true,
  listingType: 'showroom',
  address: { street: '1 Main St', city: 'Columbus', state: 'OH', zipCode: '43215', country: 'USA' },
  contactInfo: { phone: '614-555-1212', email: 'a@test.com', website: 'https://test.com' },
  coordinates: { latitude: 39.96, longitude: -83.0 },
  digitalPianoDealer: true,
}

describe('normalizeRegion', () => {
  test('codes, lowercase codes and full names', () => {
    expect(normalizeRegion('OH')).toEqual({ code: 'OH', country: 'USA' })
    expect(normalizeRegion('Fl')).toEqual({ code: 'FL', country: 'USA' })
    expect(normalizeRegion('il')).toEqual({ code: 'IL', country: 'USA' })
    expect(normalizeRegion('Ohio')).toEqual({ code: 'OH', country: 'USA' })
    expect(normalizeRegion(' new york ')).toEqual({ code: 'NY', country: 'USA' })
    expect(normalizeRegion('Manitoba')).toEqual({ code: 'MB', country: 'Canada' })
    expect(normalizeRegion('British Columbia')).toEqual({ code: 'BC', country: 'Canada' })
    expect(normalizeRegion('Québec')).toEqual({ code: 'QC', country: 'Canada' })
    expect(normalizeRegion('ON')).toEqual({ code: 'ON', country: 'Canada' })
  })
  test('PR and DC are USA', () => {
    expect(normalizeRegion('PR')).toEqual({ code: 'PR', country: 'USA' })
    expect(normalizeRegion('Puerto Rico')).toEqual({ code: 'PR', country: 'USA' })
    expect(normalizeRegion('D.C.')).toEqual({ code: 'DC', country: 'USA' })
  })
  test('unknown returns null', () => {
    expect(normalizeRegion('XX')).toBeNull()
    expect(normalizeRegion('')).toBeNull()
    expect(normalizeRegion('Narnia')).toBeNull()
  })
})

describe('normalizePostalCode', () => {
  test('US ZIP keeps leading zeros and accepts ZIP+4', () => {
    expect(normalizePostalCode('08091', 'USA')).toEqual({ value: '08091', valid: true })
    expect(normalizePostalCode('00909', 'USA')).toEqual({ value: '00909', valid: true })
    expect(normalizePostalCode('43215-1234', 'USA')).toEqual({ value: '43215-1234', valid: true })
    expect(normalizePostalCode('432151234', 'USA')).toEqual({ value: '43215-1234', valid: true })
  })
  test('bad US ZIPs are invalid', () => {
    expect(normalizePostalCode('8091', 'USA').valid).toBe(false)
    expect(normalizePostalCode('1803', 'USA').valid).toBe(false)
    expect(normalizePostalCode('ABCDE', 'USA').valid).toBe(false)
  })
  test('Canadian postal codes normalize to A1A 1A1', () => {
    expect(normalizePostalCode('v1a2g5', 'Canada')).toEqual({ value: 'V1A 2G5', valid: true })
    expect(normalizePostalCode('BC V1A 2G5', 'Canada')).toEqual({ value: 'V1A 2G5', valid: true })
    expect(normalizePostalCode('R3T-2N2', 'Canada')).toEqual({ value: 'R3T 2N2', valid: true })
    expect(normalizePostalCode('12345', 'Canada').valid).toBe(false)
  })
  test('empty is valid (required-ness is separate)', () => {
    expect(normalizePostalCode('', 'USA')).toEqual({ value: '', valid: true })
  })
})

describe('normalizePhone', () => {
  test('formats 10 digits, drops leading 1', () => {
    expect(normalizePhone('(636) 265-2866')).toEqual({ value: '636-265-2866', valid: true })
    expect(normalizePhone('1-636-265-2866')).toEqual({ value: '636-265-2866', valid: true })
    expect(normalizePhone('+1 636.265.2866')).toEqual({ value: '636-265-2866', valid: true })
    expect(normalizePhone('6362652866')).toEqual({ value: '636-265-2866', valid: true })
  })
  test('keeps extensions', () => {
    expect(normalizePhone('636-265-2866 ext 12')).toEqual({ value: '636-265-2866 ext. 12', valid: true })
    expect(normalizePhone('636 265 2866 x4')).toEqual({ value: '636-265-2866 ext. 4', valid: true })
  })
  test('strips stray text like "text/call"', () => {
    expect(normalizePhone('text/call 810-555-1234')).toEqual({ value: '810-555-1234', valid: true })
  })
  test('rejects wrong digit counts', () => {
    expect(normalizePhone('555-1234').valid).toBe(false)
    expect(normalizePhone('555-555-1234 or 555-555-9999').valid).toBe(false)
  })
})

describe('normalizeDealer', () => {
  test('province code sets Canada; full names become codes', () => {
    const out = normalizeDealer({
      address: { state: 'Manitoba', country: 'USA', zipCode: 'r3t2n2' },
      contactInfo: { phone: '(204) 555 0000' },
    })
    expect(out.address?.state).toBe('MB')
    expect(out.address?.country).toBe('Canada')
    expect(out.address?.zipCode).toBe('R3T 2N2')
    expect(out.contactInfo?.phone).toBe('204-555-0000')
  })
  test('US state code sets USA; trims and straightens apostrophes', () => {
    const out = normalizeDealer({
      dealerName: '  Nick’s  Pianos ',
      address: { street: '12 Elm St ', state: 'fl', country: 'Canada' },
    })
    expect(out.dealerName).toBe("Nick's Pianos")
    expect(out.address?.street).toBe('12 Elm St')
    expect(out.address?.state).toBe('FL')
    expect(out.address?.country).toBe('USA')
  })
  test('leaves un-normalizable values as entered', () => {
    const out = normalizeDealer({ address: { state: 'OH', zipCode: '4321' }, contactInfo: { phone: '555' } })
    expect(out.address?.zipCode).toBe('4321')
    expect(out.contactInfo?.phone).toBe('555')
  })
})

describe('validateDealer', () => {
  test('a complete showroom passes', () => {
    expect(validateDealer(showroom)).toEqual([])
  })
  test('showroom requires street, city, state, ZIP, phone, pin', () => {
    const paths = validateDealer({ ...showroom, address: {}, contactInfo: {}, coordinates: {} }).map(i => i.path)
    expect(paths).toEqual(
      expect.arrayContaining([
        'address.street',
        'address.city',
        'address.state',
        'address.zipCode',
        'contactInfo.phone',
        'coordinates.latitude',
      ]),
    )
  })
  test('a 0,0 pin counts as missing', () => {
    const paths = validateDealer({ ...showroom, coordinates: { latitude: 0, longitude: 0 } }).map(i => i.path)
    expect(paths).toContain('coordinates.latitude')
  })
  test('online needs only a website (and a category)', () => {
    const online: DealerLike = { dealerName: 'Shop', listingType: 'online', digitalPianoDealer: true }
    expect(validateDealer(online).map(i => i.path)).toEqual(['contactInfo.website'])
    expect(validateDealer({ ...online, contactInfo: { website: 'https://shop.com/kawai' } })).toEqual([])
  })
  test('every listing needs a category', () => {
    const paths = validateDealer({ ...showroom, digitalPianoDealer: false }).map(i => i.path)
    expect(paths).toEqual(['digitalPianoDealer'])
  })
  test('format errors', () => {
    const issues = validateDealer({
      ...showroom,
      address: { ...showroom.address, state: 'Ohioo', zipCode: '4321' },
      contactInfo: { phone: '555-1234', website: 'www.test.com' },
    })
    const paths = issues.map(i => i.path)
    expect(paths).toContain('address.state')
    expect(paths).toContain('address.zipCode')
    expect(paths).toContain('contactInfo.phone')
    expect(paths).toContain('contactInfo.website')
  })
  test('Canadian postal format is checked for Canada', () => {
    const issues = validateDealer({
      ...showroom,
      address: { street: '1 Rd', city: 'Winnipeg', state: 'MB', zipCode: '12345', country: 'Canada' },
    })
    expect(issues.find(i => i.path === 'address.zipCode')?.message).toContain('A1A 1A1')
  })
})

describe('isOnlineListing', () => {
  test('missing/null listingType is a showroom', () => {
    expect(isOnlineListing({})).toBe(false)
    expect(isOnlineListing({ listingType: null })).toBe(false)
    expect(isOnlineListing({ listingType: 'showroom' })).toBe(false)
    expect(isOnlineListing({ listingType: 'online' })).toBe(true)
  })
})

describe('pin sanity', () => {
  const expected = { code: 'CA', country: 'USA' as const }
  // SoCal Piano case: "Ontario, CA" geocoded to Ontario, Canada
  test('rejects a pin in the wrong country', () => {
    const r = checkPin({
      pin: { latitude: 50, longitude: -85 },
      expected,
      zipCode: '91761',
      reverse: { countryCode: 'ca', stateCode: 'ON' },
      postalCentroid: { latitude: 34.03, longitude: -117.6 },
    })
    expect(r.issues.length).toBe(2)
    expect(r.issues[0]?.message).toContain('outside the USA')
  })
  test('rejects a pin in the wrong state', () => {
    const r = checkPin({
      pin: { latitude: 36.1, longitude: -115.1 },
      expected,
      zipCode: null,
      reverse: { countryCode: 'us', stateCode: 'NV' },
      postalCentroid: null,
    })
    expect(r.issues[0]?.message).toContain('in NV')
  })
  test('rejects a pin > 25 miles from the ZIP centroid', () => {
    const r = checkPin({
      pin: { latitude: 34.5, longitude: -117.6 },
      expected,
      zipCode: '91761',
      reverse: { countryCode: 'us', stateCode: 'CA' },
      postalCentroid: { latitude: 34.03, longitude: -117.6 },
    })
    expect(r.issues.length).toBe(1)
    expect(r.issues[0]?.message).toContain('miles from ZIP')
  })
  test('accepts a nearby pin in the right state', () => {
    const r = checkPin({
      pin: { latitude: 34.05, longitude: -117.62 },
      expected,
      zipCode: '91761',
      reverse: { countryCode: 'us', stateCode: 'CA' },
      postalCentroid: { latitude: 34.03, longitude: -117.6 },
    })
    expect(r.issues).toEqual([])
    expect(r.unverified).toEqual([])
  })
  test('failed lookups become "unverified" notes, not issues', () => {
    const r = checkPin({
      pin: { latitude: 34.05, longitude: -117.62 },
      expected,
      zipCode: '91761',
      reverse: null,
      postalCentroid: null,
    })
    expect(r.issues).toEqual([])
    expect(r.unverified.length).toBe(2)
  })
  test('parseNominatimReverse', () => {
    expect(parseNominatimReverse({ country_code: 'us', 'ISO3166-2-lvl4': 'US-OH' })).toEqual({
      countryCode: 'us',
      stateCode: 'OH',
    })
    expect(parseNominatimReverse({ country_code: 'ca', state: 'British Columbia' })).toEqual({
      countryCode: 'ca',
      stateCode: 'BC',
    })
    expect(parseNominatimReverse({ country_code: 'pr' })).toEqual({ countryCode: 'us', stateCode: 'PR' })
    expect(parseNominatimReverse(undefined)).toBeNull()
  })
})

describe('findDuplicateWarnings', () => {
  test('matches name+city, street, phone, email; skips self', () => {
    const others: DealerLike[] = [
      { ...showroom }, // self (same id)
      {
        id: 'b2',
        dealerName: 'TEST PIANO CO.',
        address: { city: 'columbus', state: 'OH', street: '9 Other Rd' },
        contactInfo: { phone: '(614) 555-1212', email: 'A@test.com' },
      },
      { id: 'c3', dealerName: 'Unrelated', address: { city: 'Dayton', street: '1 Main St.' } },
      { id: 'd4', dealerName: 'Nope', address: { city: 'Akron', street: '2 Main St' } },
    ]
    const w = findDuplicateWarnings(showroom, others)
    expect(w.length).toBe(2)
    expect(w[0]).toContain('same name and city')
    expect(w[0]).toContain('same phone')
    expect(w[0]).toContain('same email')
    expect(w[1]).toContain('Unrelated')
    expect(w[1]).toContain('same street address')
  })
})

describe('legacy-safe blocking', () => {
  test('create blocks on everything', () => {
    expect(detectChangedPaths({ dealerName: 'x' }, undefined, 'create')).toBe('all')
  })
  test('untouched legacy problems are warnings; edited fields block', () => {
    const legacy = { ...showroom, contactInfo: { phone: 'call us' }, address: { ...showroom.address, zipCode: '4321' } }
    // Admin edits only the description; listingType missing on the legacy doc
    const { listingType: _omit, ...legacyNoType } = legacy
    const incoming = { ...legacy, listingType: 'showroom', description: 'New copy' }
    const changed = detectChangedPaths(incoming, legacyNoType, 'update')
    expect(changed).toEqual(new Set())

    const issues = validateDealer(normalizeDealer(incoming))
    const split = splitIssues(issues, changed)
    expect(split.errors).toEqual([])
    expect(split.warnings.map(i => i.path).sort()).toEqual(['address.zipCode', 'contactInfo.phone'])

    // Now the admin edits the phone (still bad) → that one blocks, ZIP stays a warning
    const edited = { ...incoming, contactInfo: { phone: 'still bad' } }
    const changed2 = detectChangedPaths(edited, legacyNoType, 'update')
    const split2 = splitIssues(validateDealer(normalizeDealer(edited)), changed2)
    expect(split2.errors.map(i => i.path)).toEqual(['contactInfo.phone'])
    expect(split2.warnings.map(i => i.path)).toEqual(['address.zipCode'])
  })
  test('partial updates (fields absent from data) count as unchanged', () => {
    expect(detectChangedPaths({ leadCount: 5 }, showroom, 'update')).toEqual(new Set())
  })
  test('re-activating or switching type re-applies every rule', () => {
    const changed = detectChangedPaths({ ...showroom, isActive: true }, { ...showroom, isActive: false }, 'update')
    const split = splitIssues(
      validateDealer({ ...showroom, contactInfo: {} }),
      changed,
    )
    expect(split.errors.map(i => i.path)).toEqual(['contactInfo.phone'])
  })
  test('inactive listings never block', () => {
    const split = splitIssues(validateDealer({ ...showroom, isActive: false, address: {} }), 'all', {
      exempt: true,
    })
    expect(split.errors).toEqual([])
    expect(split.warnings.length).toBeGreaterThan(0)
  })
})
