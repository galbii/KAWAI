/**
 * The /pianos/<category> grid's "Recommended" sort must equal the mega menu
 * "All" tab order for the same products.
 * Run with: bun test src/lib/piano/category-product-sort.test.ts
 */

import { describe, test, expect } from 'bun:test'
import { sortNavProducts } from '@/lib/navigation/nav-product-sort'
import { buildFeaturedMap } from './featured-sort'
import { sortCategoryProducts, type CategorySortable } from './category-product-sort'

type CatalogFixture = Omit<CategorySortable, 'shopifyCollections'> & {
  id: string
  shopifyCollections: { title: string; handle: string }[]
}

let seq = 0
function product(
  model: string,
  opts: { featured?: boolean; collections?: string[]; msrp?: number | null } = {},
): CatalogFixture {
  seq += 1
  return {
    id: String(seq),
    model,
    name: `Kawai ${model}`,
    featured: opts.featured ?? false,
    shopifyCollections: (opts.collections ?? []).map((handle) => ({ title: handle, handle })),
    price: opts.msrp === undefined ? { msrp: 10000 } : { msrp: opts.msrp },
  }
}

/** Same product, in the NavProduct shape the mega menu sorts. */
function toNav(p: CatalogFixture) {
  return {
    id: p.id,
    model: p.model,
    title: p.name ?? p.model,
    isFeatured: p.featured === true,
    collectionIds: p.shopifyCollections.map((c) => c.handle),
  }
}

const models = (items: { model: string | null }[]) => items.map((p) => p.model)

const featuredMap = buildFeaturedMap([
  { handle: 'master-series', featured: true, collectionPriority: 10 },
  { handle: 'k-series-professional', featured: true, collectionPriority: 5 },
  { handle: 'aures-hybrids', featured: true, collectionPriority: 1 },
])

// Upright pool in DB order (visibility.sortOrder, name), with some unpriced models.
const upright: CatalogFixture[] = [
  product('K-800', { collections: ['k-series-professional'] }),
  product('K-700', { collections: ['k-series-professional'] }),
  product('K-200', { collections: ['k-series-professional'] }),
  product('K-500 Limited Edition', { collections: ['k-series-professional'] }),
  product('K-500', { collections: ['k-series-professional'] }),
  product('K-400', { collections: ['k-series-professional'] }),
  product('K-300', { collections: ['k-series-professional'] }),
  product('MS134', { collections: ['master-series'], msrp: null }),
  product('MS130', { collections: ['master-series'], msrp: null }),
  product('MS123', { collections: ['master-series'], msrp: null }),
  product('506N'),
  product('K-15'),
  product('ST-1', { msrp: null }),
  product('K600', { collections: ['k-series-professional'] }),
  product('K15ATX4', { collections: ['aures-hybrids'] }),
]

describe('category grid "Recommended" sort', () => {
  test('equals the mega menu "All" order for the same products', () => {
    const menu = sortNavProducts(upright.map(toNav), featuredMap)
    expect(models(sortCategoryProducts(upright, 'default', featuredMap))).toEqual(models(menu))
    expect(models(sortCategoryProducts(upright, 'default', featuredMap, 'cad'))).toEqual(models(menu))
  })

  test('follows the menu exactly: unpriced models are not floated down', () => {
    expect(models(sortCategoryProducts(upright, 'default', featuredMap))).toEqual([
      'MS123', 'MS130', 'MS134', //   featured collection priority 10 (unpriced, still first)
      'K-200', 'K-300', 'K-400', 'K-500', 'K600', 'K-700', 'K-800', // priority 5, natural
      '506N', 'K-15', 'ST-1', //      core, no featured collection
      'K-500 Limited Edition', //     derivatives last: priority 5 …
      'K15ATX4', //                   … then priority 1
    ])
  })

  test('a collection pill (filtered subset) matches the menu pill order', () => {
    const pill = upright.filter((p) => p.shopifyCollections.some((c) => c.handle === 'k-series-professional'))
    const menu = sortNavProducts(pill.map(toNav), featuredMap)
    expect(models(sortCategoryProducts(pill, 'default', featuredMap))).toEqual(models(menu))
  })

  test('DB order cannot change the order', () => {
    const base = models(sortCategoryProducts(upright, 'default', featuredMap))
    expect(models(sortCategoryProducts([...upright].reverse(), 'default', featuredMap))).toEqual(base)
  })

  test('is non-mutating', () => {
    const snapshot = models(upright)
    sortCategoryProducts(upright, 'default', featuredMap)
    sortCategoryProducts(upright, 'price-asc', featuredMap)
    expect(models(upright)).toEqual(snapshot)
  })
})

describe('category grid other sorts (unchanged)', () => {
  const pool = [
    product('B', { msrp: 3000 }),
    product('A', { msrp: null }),
    product('C', { msrp: 1000 }),
  ]

  test('price sorts float priced items above unpriced ones', () => {
    expect(models(sortCategoryProducts(pool, 'price-asc', featuredMap))).toEqual(['C', 'B', 'A'])
    expect(models(sortCategoryProducts(pool, 'price-desc', featuredMap))).toEqual(['B', 'C', 'A'])
  })

  test('name A–Z keeps the priced-first pass, as before', () => {
    expect(models(sortCategoryProducts(pool, 'name-asc', featuredMap))).toEqual(['B', 'C', 'A'])
  })

  test('CA uses the CAD price for the priced-first pass', () => {
    const ca = [
      product('Y', { msrp: null }),
      { ...product('X', { msrp: null }), priceCAD: { price: 5000, msrp: null } },
    ]
    expect(models(sortCategoryProducts(ca, 'price-asc', featuredMap, 'cad'))).toEqual(['X', 'Y'])
    expect(models(sortCategoryProducts(ca, 'price-asc', featuredMap, 'us'))).toEqual(['Y', 'X'])
  })
})
