import { SANS } from './tokens'

/**
 * A slim announcement strip (kawai-store-clearance-banner, Dec 2, 2026):
 * the client's lines, as written, in small semibold white type on
 * kawai-black (~17:1), with a kawai-red-400 dot between them (decorative).
 * Plain text, never a heading, so the page keeps its one h1.
 *
 * Shared by the store holiday page's hero (SaleHero, `hero.announcement`) and
 * the storefront home page (/store/<slug>). Server-safe: no hooks, no
 * client-only state, so it renders the same on the server and the client.
 * Lines stack on phones and sit on one row from `sm` up.
 */
export function SaleAnnouncement({ lines }: { lines: readonly string[] }) {
  if (lines.length === 0) return null
  return (
    <div data-hero-announcement className="bg-kawai-black px-5 py-2.5 text-white sm:px-10" style={{ fontFamily: SANS }}>
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-center gap-0.5 text-center sm:flex-row sm:flex-wrap sm:gap-x-4 sm:gap-y-1">
        {lines.map((line, i) => (
          <p
            key={line}
            className="flex items-center gap-4 text-[0.8125rem] font-semibold leading-5 tracking-[0.03em] sm:text-[0.875rem]"
          >
            {i > 0 && <span aria-hidden className="hidden h-1.5 w-1.5 shrink-0 rounded-full bg-kawai-red-400 sm:block" />}
            <span>{line}</span>
          </p>
        ))}
      </div>
    </div>
  )
}
