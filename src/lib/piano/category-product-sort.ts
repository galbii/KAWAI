/**
 * Sort for the /pianos/<category> grid (PianoPagesBrowser).
 *
 *  - "Recommended" (`default`) is the shared collection sort — the same order the
 *    mega menu's "All" tab and collection pills use (collection-sort.ts). No price
 *    pass here: price is deliberately not a key, or unpriced models fall out of
 *    menu order.
 *  - The other sorts keep their old behavior, including floating priced items
 *    above unpriced ones.
 *
 * Pure and client-safe. Legacy-last is applied by the caller.
 */

import { sortCollectionProducts, type CollectionSortable } from './collection-sort'

/** 'default' (Recommended) | 'name-asc' | 'price-asc' | 'price-desc'. Unknown keys only get the price pass, as before. */
export type CategorySortKey = 'default' | 'name-asc' | 'price-asc' | 'price-desc' | (string & {})

export interface CategorySortable extends CollectionSortable {
  model: string
  price?: { msrp?: number | null } | null
  priceCAD?: { price?: number | null; msrp?: number | null } | null
  salePrice?: number | null
}

/** Non-mutating. */
export function sortCategoryProducts<T extends CategorySortable>(
  products: T[],
  sort: CategorySortKey,
  featuredMap: Map<string, number>,
  site: 'us' | 'cad' = 'us',
): T[] {
  if (sort === 'default') return sortCollectionProducts(products, featuredMap)

  const items = [...products]
  switch (sort) {
    case 'name-asc':
      items.sort((a, b) => (a.model ?? '').localeCompare(b.model ?? ''))
      break
    case 'price-asc':
      items.sort((a, b) => (a.price?.msrp ?? 0) - (b.price?.msrp ?? 0))
      break
    case 'price-desc':
      items.sort((a, b) => (b.price?.msrp ?? 0) - (a.price?.msrp ?? 0))
      break
  }

  // Float items with a price above items without one.
  const hasPrice = (p: T) => {
    const msrp = site === 'cad' ? (p.priceCAD?.price ?? p.priceCAD?.msrp ?? p.price?.msrp) : p.price?.msrp
    return msrp != null || p.salePrice != null
  }
  return items.sort((a, b) => Number(!hasPrice(a)) - Number(!hasPrice(b)))
}
