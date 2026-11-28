/**
 * The category grid's featured map is built from getCollectionsForCategory's
 * select + mapping (category-collections.ts). If `collectionPriority` is dropped
 * there, every featured collection ties at 0 and the grid no longer matches the
 * mega menu (QA fail, 2026-11-27). These tests go through that real path.
 * Run with: bun test src/lib/piano/category-collections.test.ts
 */

import { describe, test, expect } from 'bun:test'
import { sortNavProducts } from '@/lib/navigation/nav-product-sort'
import { buildFeaturedMap } from './featured-sort'
import { sortCategoryProducts } from './category-product-sort'
import { CATEGORY_COLLECTIONS_SELECT, buildCategoryFeaturedMap, toCategoryCollection } from './category-collections'

/** Simulates payload.find with `select`: only selected keys come back. */
function applySelect(doc: Record<string, unknown>, select: Record<string, boolean>) {
  return Object.fromEntries(Object.entries(doc).filter(([k]) => select[k])) as {
    title: string
    handle: string
  } & Record<string, unknown>
}

// Raw Collections docs as stored (extra fields included).
const rawCollections = [
  { title: 'K Series Professional', handle: 'k-series-professional', featured: true, collectionPriority: 5, productCount: 9, pianoCategories: ['upright'] },
  { title: 'Master Series', handle: 'master-series', featured: true, collectionPriority: 10, productCount: 3, pianoCategories: ['upright'] },
  { title: 'AURES Hybrids', handle: 'aures-hybrids', featured: true, collectionPriority: 1, productCount: 4, pianoCategories: ['upright', 'hybrid'] },
  { title: 'Clearance', handle: 'clearance', featured: false, collectionPriority: 50, productCount: 2, pianoCategories: ['upright'] },
]

/** The category page's map: select → toCategoryCollection → buildFeaturedMap. */
const categoryMap = buildFeaturedMap(
  rawCollections.map((d) => toCategoryCollection(applySelect(d, CATEGORY_COLLECTIONS_SELECT))),
)

/** The menu's map: getNavCollections maps collectionPriority straight through. */
const menuMap = buildFeaturedMap(rawCollections)

function product(model: string, collections: string[] = []) {
  return {
    id: model,
    model,
    name: `Kawai ${model}`,
    featured: false,
    shopifyCollections: collections.map((handle) => ({ title: handle, handle })),
    price: { msrp: 10000 },
  }
}

const upright = [
  product('K-800', ['k-series-professional']),
  product('K-200', ['k-series-professional']),
  product('MS134', ['master-series']),
  product('MS123', ['master-series']),
  product('506N'),
  product('K15ATX4', ['aures-hybrids']),
  product('K-15', ['clearance']),
]

describe('category page featured map (getCollectionsForCategory path)', () => {
  test('the select includes collectionPriority and the mapping keeps it', () => {
    expect(CATEGORY_COLLECTIONS_SELECT.collectionPriority).toBe(true)
    const mapped = toCategoryCollection(applySelect(rawCollections[1]!, CATEGORY_COLLECTIONS_SELECT))
    expect(mapped.collectionPriority).toBe(10)
  })

  test('builds the same featured map as the mega menu', () => {
    expect([...categoryMap.entries()].sort()).toEqual([...menuMap.entries()].sort())
    expect(categoryMap.get('master-series')).toBe(10)
  })

  test('grid order equals menu order end to end (Master Series first)', () => {
    const grid = sortCategoryProducts(upright, 'default', categoryMap)
    const menu = sortNavProducts(
      upright.map((p) => ({
        id: p.id,
        model: p.model,
        title: p.name,
        isFeatured: false,
        collectionIds: p.shopifyCollections.map((c) => c.handle),
      })),
      menuMap,
    )
    expect(grid.map((p) => p.model)).toEqual(menu.map((p) => p.model))
    expect(grid.slice(0, 2).map((p) => p.model)).toEqual(['MS123', 'MS134'])
  })

  test('missing priority maps to null (default 0), not undefined', () => {
    const mapped = toCategoryCollection({ title: 'X', handle: 'x', featured: true })
    expect(mapped.collectionPriority).toBeNull()
  })
})

describe('category grid uses all featured collections, like the menu', () => {
  // Live data shape (2026-11-27): gl-series is featured but tagged only "grand".
  const allFeatured = [
    { handle: 'novus-series', featured: true, collectionPriority: 99 },
    { handle: 'gl-series', featured: true, collectionPriority: 0 },
  ]
  const hybridScoped = [toCategoryCollection({ title: 'Novus', handle: 'novus-series', featured: true, collectionPriority: 99 })]

  const hybrid = [
    product('NV6', ['novus-series']),
    product('GL10-ATX4', ['anytime-pianos']),
    product('GL30ATX2', ['gl-series']),
    product('GL-30 AURES 2', ['gl-series', 'aures']),
  ]
  const toNav = (p: ReturnType<typeof product>) => ({
    id: p.id,
    model: p.model,
    title: p.name,
    isFeatured: false,
    collectionIds: p.shopifyCollections.map((c) => c.handle),
  })

  test('hybrid: GL-30 derivatives in grand-tagged gl-series rank as in the menu', () => {
    const map = buildCategoryFeaturedMap(allFeatured, hybridScoped)
    const grid = sortCategoryProducts(hybrid, 'default', map).map((p) => p.model)
    const menu = sortNavProducts(hybrid.map(toNav), buildFeaturedMap(allFeatured)).map((p) => p.model)
    expect(grid).toEqual(menu)
    expect(grid).toEqual(['NV6', 'GL30ATX2', 'GL-30 AURES 2', 'GL10-ATX4'])
  })

  test('the category-scoped list alone would miss that boost (why allFeatured is passed)', () => {
    const scopedOnly = buildCategoryFeaturedMap(undefined, hybridScoped)
    expect(sortCategoryProducts(hybrid, 'default', scopedOnly).map((p) => p.model)).toEqual([
      'NV6', 'GL10-ATX4', 'GL30ATX2', 'GL-30 AURES 2',
    ])
  })
})
