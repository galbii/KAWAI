/**
 * Storefront holiday closures (Storefronts → Showroom Location → Holiday Closures).
 *
 * Payload stores day-only dates normalised to 12:00 in the editor's timezone,
 * so the UTC calendar date (first 10 chars of the ISO string) is the day the
 * editor picked for any US timezone. Closures are compared against "today" in
 * Mountain time (the westernmost store) so one never disappears before its
 * last day has ended at any showroom.
 */

export type HolidayClosureInput = {
  label?: string | null
  startDate?: string | null
  endDate?: string | null
}

export type HolidayClosure = {
  label: string | null
  dates: string
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function dayKey(iso: string | null | undefined): string | null {
  if (!iso) return null
  const key = iso.slice(0, 10)
  return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : null
}

function todayKey(now: Date): string {
  // en-CA formats as YYYY-MM-DD
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Denver',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

function parts(key: string): { y: number; m: number; d: number } {
  const [y, m, d] = key.split('-').map(Number)
  return { y: y ?? 0, m: m ?? 1, d: d ?? 1 }
}

/** "Dec 24", "Dec 24–27", "Dec 31 – Jan 1" */
export function formatClosureRange(startKey: string, endKey: string): string {
  const s = parts(startKey)
  const e = parts(endKey)
  const sMon = MONTHS[s.m - 1]
  const eMon = MONTHS[e.m - 1]
  if (startKey === endKey) return `${sMon} ${s.d}`
  if (s.y === e.y && s.m === e.m) return `${sMon} ${s.d}–${e.d}`
  return `${sMon} ${s.d} – ${eMon} ${e.d}`
}

/** Closures whose last day is today or later, sorted by start date. */
export function upcomingClosures(
  closures: HolidayClosureInput[] | null | undefined,
  now: Date = new Date(),
): HolidayClosure[] {
  if (!closures?.length) return []
  const today = todayKey(now)
  return closures
    .map((c) => {
      const start = dayKey(c.startDate)
      if (!start) return null
      const rawEnd = dayKey(c.endDate) ?? start
      const end = rawEnd < start ? start : rawEnd
      return { start, end, label: c.label?.trim() || null }
    })
    .filter((c): c is { start: string; end: string; label: string | null } => c !== null && c.end >= today)
    .sort((a, b) => a.start.localeCompare(b.start))
    .map((c) => ({ label: c.label, dates: formatClosureRange(c.start, c.end) }))
}
