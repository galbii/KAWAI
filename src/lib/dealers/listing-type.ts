/**
 * Dealer listing type helpers (client- and server-safe, no Payload imports).
 *
 * `listingType` was added after launch, so records saved before it existed have
 * no key in Mongo. Treat missing/null as a showroom everywhere.
 */
export type DealerListingType = 'showroom' | 'online'

export function isOnlineListing(
  dealer: { listingType?: string | null } | null | undefined,
): boolean {
  return dealer?.listingType === 'online'
}
