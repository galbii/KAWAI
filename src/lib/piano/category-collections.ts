/**
 * Shape of the collections fed to the /pianos/<category> grid
 * (getCollectionsForCategory → PianoPagesBrowser → buildFeaturedMap).
 *
 * Kept pure (no Payload import) so a test can prove the select + mapping carry
 * `collectionPriority`. Without it every featured collection ties at 0 and the
 * grid stops matching the mega menu order.
 */

import type { CollectionForBrowser, FeaturedCollection } from '@/lib/payload/queries'
import { buildFeaturedMap } from './featured-sort'

export const CATEGORY_COLLECTIONS_SELECT = {
  title: true,
  handle: true,
  pianoCategories: true,
  featured: true,
  collectionPriority: true,
  youtubeUrl: true,
  media: true,
  imageUrl: true,
  heading: true,
  subheading: true,
  textColor: true,
  textAlignment: true,
  overlayOpacity: true,
  headingSize: true,
  fontFamily: true,
  bannerSize: true,
} as const

type CategoryCollectionDoc = { title: string; handle: string } & Record<string, unknown>

export function toCategoryCollection(d: CategoryCollectionDoc): CollectionForBrowser {
  const media = d.media
  const mediaObjectUrl =
    media && typeof media === 'object' ? (((media as { url?: string | null }).url as string | null | undefined) ?? null) : null
  return {
    title: d.title,
    handle: d.handle,
    pianoCategories: (d.pianoCategories as string[] | null | undefined) ?? null,
    featured: (d.featured as boolean | null | undefined) ?? null,
    collectionPriority: typeof d.collectionPriority === 'number' ? d.collectionPriority : null,
    youtubeUrl: (d.youtubeUrl as string | null | undefined) ?? null,
    mediaUrl: mediaObjectUrl,
    imageUrl: (d.imageUrl as string | null | undefined) ?? null,
    heading: (d.heading as string | null | undefined) ?? null,
    subheading: (d.subheading as string | null | undefined) ?? null,
    textColor: (d.textColor as string | null | undefined) ?? null,
    textAlignment: (d.textAlignment as string | null | undefined) ?? null,
    overlayOpacity: (d.overlayOpacity as number | null | undefined) ?? null,
    headingSize: (d.headingSize as string | null | undefined) ?? null,
    fontFamily: (d.fontFamily as string | null | undefined) ?? null,
    bannerSize: (d.bannerSize as string | null | undefined) ?? null,
  }
}

/**
 * Featured map for the category grid's "Recommended" sort. Uses every featured
 * collection (getFeaturedCollections), the same set the mega menu uses — a
 * product can sit in a featured collection tagged for another category (hybrid
 * GL30ATX2 in the grand-tagged gl-series). Falls back to the category-scoped
 * collections only when the full list isn't passed.
 */
export function buildCategoryFeaturedMap(
  allFeatured: FeaturedCollection[] | null | undefined,
  categoryCollections: CollectionForBrowser[] | null | undefined,
): Map<string, number> {
  return buildFeaturedMap(allFeatured ?? categoryCollections ?? [])
}
